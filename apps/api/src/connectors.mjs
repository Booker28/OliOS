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

const normalize = (value) => String(value || "").toLowerCase().replace(/[ä]/g,"a").replace(/[ö]/g,"o").replace(/[ü]/g,"u");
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
const haystack = (e) => normalize(`${e.entity_id} ${e.attributes?.friendly_name || ""} ${e.attributes?.device_class || ""}`);

function explicit(states, ids = []) { return ids.map((id) => states.find((s) => s.entity_id === id)).find(Boolean); }
function detect(states, groups, exclusions = []) {
  return states.find((entity) => {
    const h = haystack(entity);
    const validDomain = entity.entity_id.startsWith("sensor.") || entity.entity_id.startsWith("number.");
    return validDomain && numeric(entity) !== null && groups.some((group) => group.every((word) => h.includes(word))) && !exclusions.some((word) => h.includes(word));
  });
}

export function mapHomeAssistant(states, map) {
  const e = map.energy || {};
  const solar = explicit(states, e.solarPower) || detect(states, [["wechselrichter","leistung"],["inverter","active power"],["pv","power"],["solar","power"]], ["daily","tag","yield","ertrag","forecast"]);
  const home = explicit(states, e.homePower) || detect(states, [["haus","verbrauch"],["home","consumption"],["load","power"],["verbrauch","leistung"]], ["daily","energy"]);
  const grid = explicit(states, e.gridPower) || detect(states, [["netz","leistung"],["grid","power"],["meter","active power"]], ["phase a","phase b","phase c","l1","l2","l3"]);
  const batterySoc = explicit(states, e.batterySoc) || detect(states, [["luna","soc"],["battery","state of capacity"],["battery","soc"],["speicher","ladezustand"]]);
  const batteryPower = explicit(states, e.batteryPower) || detect(states, [["luna","power"],["battery","power"],["speicher","leistung"]], ["soc"]);
  const wallbox = explicit(states, e.wallboxPower) || detect(states, [["wallbox","power"],["charger","power"],["ladeleistung"]]);
  const dailyYield = explicit(states, e.dailyYield) || detect(states, [["wechselrichter","tagesertrag"],["daily","yield"],["pv","today"],["solar","today"]]);
  const phaseEntities = states.filter((x) => /shelly/.test(haystack(x)) && /(phase a|phase b|phase c|phase_1|phase_2|phase_3|l1|l2|l3)/.test(haystack(x)) && /(power|leistung)/.test(haystack(x)));
  const phaseHomeKw = phaseEntities.length >= 2 ? phaseEntities.reduce((sum,x)=>sum+(toKw(x)||0),0) : null;
  const solarKw = toKw(solar);
  const homeKw = toKw(home) ?? phaseHomeKw;
  const gridKw = toKw(grid);
  const batteryPercent = numeric(batterySoc);
  const batteryKw = toKw(batteryPower);
  const wallboxKw = toKw(wallbox);
  const dailyYieldKwh = toKwh(dailyYield);
  const selfSufficiencyPercent = homeKw && gridKw !== null ? Math.max(0, Math.min(100, Math.round(((homeKw - Math.max(gridKw,0)) / homeKw) * 100))) : null;
  return {
    status: "live", source: "Home Assistant", updatedAt: new Date().toISOString(),
    solarKw, homeKw, gridKw, batteryPercent, batteryKw, wallboxKw, dailyYieldKwh, selfSufficiencyPercent,
    entities: { solarPower: solar?.entity_id || null, homePower: home?.entity_id || (phaseHomeKw !== null ? phaseEntities.map(x=>x.entity_id).join(", ") : null), gridPower: grid?.entity_id || null, batterySoc: batterySoc?.entity_id || null, batteryPower: batteryPower?.entity_id || null, wallboxPower: wallbox?.entity_id || null, dailyYield: dailyYield?.entity_id || null }
  };
}

export function mapHomeState(states, map) {
  const unavailable = states.filter((e)=>["unavailable","unknown"].includes(e.state)).length;
  const activeLights = states.filter((e)=>e.entity_id.startsWith("light.") && e.state === "on");
  const openContacts = states.filter((e)=>e.entity_id.startsWith("binary_sensor.") && e.state === "on" && ["door","window","garage_door","opening"].includes(e.attributes?.device_class));
  const zone = states.find((e)=>e.entity_id === (map.homeZone || "zone.zuhause"));
  return { status:"live", source:"Home Assistant", updatedAt:new Date().toISOString(), peopleHome: numeric(zone), homeZone: map.homeZone || "zone.zuhause", activeLights: activeLights.map(e=>({id:e.entity_id,name:e.attributes?.friendly_name || e.entity_id})), openContacts: openContacts.map(e=>({id:e.entity_id,name:e.attributes?.friendly_name || e.entity_id})), unavailableEntities: unavailable, totalEntities: states.length };
}

export function mapCalendar(states) {
  return states.filter((e)=>e.entity_id.startsWith("calendar.") && e.state === "on").map((e)=>({ id:e.entity_id, title:e.attributes?.message || e.attributes?.friendly_name || e.entity_id, start:e.attributes?.start_time || null, end:e.attributes?.end_time || null, location:e.attributes?.location || null })).sort((a,b)=>String(a.start).localeCompare(String(b.start)));
}
