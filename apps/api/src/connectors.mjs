import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.resolve(here, "../config/entity-map.json");
const safeRequestUrl = (url) => `${url.origin}${url.pathname}`;

function homeAssistantRequestError(error, requestUrl, signal) {
  const timedOut = signal.aborted && signal.reason?.name === "TimeoutError";
  const code = error?.cause?.code || error?.code;
  const reason = timedOut ? "timed out after 8000 ms" : code ? `failed (${code})` : `failed (${error?.name || "unknown error"})`;
  const wrapped = new Error(`Home Assistant request ${reason}: ${safeRequestUrl(requestUrl)}`, { cause: error });
  if (code) wrapped.code = code;
  return wrapped;
}

export async function readEntityMap() {
  try { return JSON.parse(await fs.readFile(configPath, "utf8")); }
  catch { return { homeZone: "zone.zuhause", energy: {} }; }
}

export class HomeAssistantConnector {
  constructor({ url = process.env.HA_URL, token = process.env.HA_TOKEN } = {}) {
    this.url = (url || "http://homeassistant.local:8123").replace(/\/$/, "");
    this.token = token || "";
  }
  get configured() { return Boolean(this.url && this.token); }
  async request(pathname, init = {}) {
    if (!this.configured) throw new Error("Home Assistant token is not configured");
    let requestUrl;
    try { requestUrl = new URL(pathname, `${this.url}/`); }
    catch (error) { throw new Error("Home Assistant URL is invalid; expected an absolute http:// or https:// URL", { cause: error }); }
    const signal = AbortSignal.timeout(8000);
    let response;
    try {
      response = await fetch(requestUrl, {
        ...init,
        headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json", ...(init.headers || {}) },
        signal,
      });
    } catch (error) {
      throw homeAssistantRequestError(error, requestUrl, signal);
    }
    if (!response.ok) throw new Error(`Home Assistant HTTP ${response.status}: ${safeRequestUrl(requestUrl)}`);
    try { return await response.json(); }
    catch (error) { throw new Error(`Home Assistant returned invalid JSON: ${safeRequestUrl(requestUrl)}`, { cause: error }); }
  }
  async states() { return this.request("/api/states"); }
  async status() { return this.request("/api/"); }
  async callService(domain, service, data) {
    return this.request(`/api/services/${domain}/${service}`, { method: "POST", body: JSON.stringify(data) });
  }
}

const numeric = (entity) => {
  const n = Number.parseFloat(entity?.state);
  return Number.isFinite(n) ? n : null;
};
const unit = (entity) => String(entity?.attributes?.unit_of_measurement || "").toLowerCase();
const toKw = (entity) => {
  const n = numeric(entity); if (n === null) return null;
  return unit(entity) === "w" ? n / 1000 : n;
};
const toKwh = (entity) => {
  const n = numeric(entity); if (n === null) return null;
  return unit(entity) === "wh" ? n / 1000 : n;
};

function explicit(states, ids = []) { return ids.map((id) => states.find((s) => s.entity_id === id)).find(Boolean); }

export function mapHomeAssistant(states, map, meta = {}) {
  const e = map.energy || {};
  const solar = explicit(states, e.solarPower);
  const home = explicit(states, e.homePower);
  const grid = explicit(states, e.gridPower);
  const batterySoc = explicit(states, e.batterySoc);
  const batteryPower = explicit(states, e.batteryPower);
  const wallbox = explicit(states, e.wallboxPower);
  const dailyYield = explicit(states, e.dailyYield);
  const solarKw = toKw(solar);
  const homeKw = toKw(home);
  const gridKw = toKw(grid);
  const batteryPercent = numeric(batterySoc);
  const batteryKw = toKw(batteryPower);
  const wallboxKw = toKw(wallbox);
  const dailyYieldKwh = toKwh(dailyYield);
  const selfSufficiencyPercent = homeKw && gridKw !== null ? Math.max(0, Math.min(100, Math.round(((homeKw - Math.max(gridKw,0)) / homeKw) * 100))) : null;
  return {
    status: meta.status || "live", source: "Home Assistant", updatedAt: meta.updatedAt || null,
    solarKw, homeKw, gridKw, batteryPercent, batteryKw, wallboxKw, dailyYieldKwh, selfSufficiencyPercent,
    entities: { solarPower: solar?.entity_id || null, homePower: home?.entity_id || null, gridPower: grid?.entity_id || null, batterySoc: batterySoc?.entity_id || null, batteryPower: batteryPower?.entity_id || null, wallboxPower: wallbox?.entity_id || null, dailyYield: dailyYield?.entity_id || null }
  };
}

export function mapHomeState(states, map, meta = {}) {
  const unavailable = states.filter((e)=>["unavailable","unknown"].includes(e.state)).length;
  const activeLights = states.filter((e)=>e.entity_id.startsWith("light.") && e.state === "on");
  const contacts = states.filter((e)=>e.entity_id.startsWith("binary_sensor.") && ["door","window","garage_door","opening"].includes(e.attributes?.device_class));
  const openContacts = contacts.filter((e)=>e.state === "on");
  const zone = states.find((e)=>e.entity_id === (map.homeZone || "zone.zuhause"));
  return { status:meta.status || "live", source:"Home Assistant", updatedAt:meta.updatedAt || null, peopleHome:numeric(zone), homeZone:map.homeZone || "zone.zuhause", activeLights:activeLights.map(e=>({id:e.entity_id,name:e.attributes?.friendly_name || e.entity_id})), openContacts:openContacts.map(e=>({id:e.entity_id,name:e.attributes?.friendly_name || e.entity_id})), mappedContacts:contacts.map(e=>({id:e.entity_id,name:e.attributes?.friendly_name || e.entity_id,state:e.state})), unavailableEntities:unavailable, totalEntities:states.length };
}

export function homeAssistantDataStatus(cache, now = Date.now(), staleAfterMs = 60_000) {
  if (!cache.states || !cache.lastSuccessAt) return "offline";
  if (cache.error || now - cache.lastSuccessAt > staleAfterMs) return "stale";
  return "live";
}

const entityText = (entity) => !entity || ["unknown","unavailable"].includes(entity.state) ? null : entity.state;
const entityBoolean = (entity) => entityText(entity) === null ? null : entity.state === "on";

export function mapVehicle(states, map, meta = {}, now = Date.now(), staleAfterMs = 6 * 60 * 60 * 1000) {
  const configured=map.vehicle || {};
  const entities=Object.fromEntries(Object.entries(configured).map(([key,ids])=>[key,explicit(states,ids)]));
  const vehicleUpdatedAt=entityText(entities.lastUpdate);
  const vehicleUpdatedMs=vehicleUpdatedAt?new Date(vehicleUpdatedAt).getTime():0;
  const connectionState=entityText(entities.connectionStatus);
  const baseStatus=meta.status || "live";
  const status=baseStatus!=="live"?baseStatus:connectionState===null||(vehicleUpdatedMs&&now-vehicleUpdatedMs>staleAfterMs)?"stale":"live";
  return {
    status,
    source:"Home Assistant · Audi",
    updatedAt:vehicleUpdatedMs?new Date(vehicleUpdatedMs).toISOString():meta.updatedAt||null,
    batteryPercent:numeric(entities.batterySoc),
    electricRangeKm:numeric(entities.electricRange),
    odometerKm:numeric(entities.odometer),
    chargingStatus:entityText(entities.chargingStatus),
    charging:entityBoolean(entities.charging),
    chargingPowerKw:toKw(entities.chargingPower),
    remainingChargingMinutes:null,
    cableConnected:entityBoolean(entities.chargingCable),
    lockState:entityText(entities.lockState),
    doorsOpen:entityBoolean(entities.doorsOpen),
    windowsOpen:entityBoolean(entities.windowsOpen),
    climateState:entityText(entities.climateState),
    locationAvailable:Boolean(entityText(entities.location)),
    entities:Object.fromEntries(Object.entries(entities).map(([key,entity])=>[key,entity?.entity_id||null])),
  };
}

export function mapCalendar(states) {
  return states.filter((e)=>e.entity_id.startsWith("calendar.") && e.state === "on").map((e)=>({ id:e.entity_id, title:e.attributes?.message || e.attributes?.friendly_name || e.entity_id, start:e.attributes?.start_time || null, end:e.attributes?.end_time || null, location:e.attributes?.location || null })).sort((a,b)=>String(a.start).localeCompare(String(b.start)));
}
