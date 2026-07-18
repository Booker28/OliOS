import assert from "node:assert/strict";
import test from "node:test";
import { homeAssistantDataStatus, mapHomeAssistant, mapHomeState } from "../src/connectors.mjs";

const entity = (entity_id, state, friendly_name, unit_of_measurement, device_class) => ({
  entity_id,
  state: String(state),
  attributes: {friendly_name, unit_of_measurement, device_class},
});

const map = {
  homeZone: "zone.zuhause",
  energy: {
    solarPower: ["sensor.wechselrichter_wirkleistung"],
    homePower: ["sensor.shelly_total"],
    gridPower: ["sensor.stromzahler_wirkleistung"],
    batterySoc: ["sensor.batterien_batterieladung"],
    batteryPower: ["sensor.batterien_lade_entladeleistung"],
    dailyYield: ["sensor.wechselrichter_tagesertrag"],
    wallboxPower: [],
  },
};

test("maps only explicitly configured energy entities and converts units", () => {
  const states = [
    entity("sensor.wechselrichter_eingangsleistung", 9999, "Misleading PV candidate", "W", "power"),
    entity("sensor.wechselrichter_wirkleistung", 402, "Wechselrichter Wirkleistung", "W", "power"),
    entity("sensor.shelly_total", 97, "Haus", "W", "power"),
    entity("sensor.stromzahler_wirkleistung", -250, "Netz", "W", "power"),
    entity("sensor.batterien_batterieladung", 87, "Batterie", "%", "battery"),
    entity("sensor.batterien_lade_entladeleistung", -186, "Batterieleistung", "W", "power"),
    entity("sensor.wechselrichter_tagesertrag", 45.78, "Tagesertrag", "kWh", "energy"),
  ];
  const result = mapHomeAssistant(states, map, {status:"live", updatedAt:"2026-07-18T18:00:00.000Z"});
  assert.equal(result.solarKw, 0.402);
  assert.equal(result.homeKw, 0.097);
  assert.equal(result.gridKw, -0.25);
  assert.equal(result.batteryPercent, 87);
  assert.equal(result.batteryKw, -0.186);
  assert.equal(result.dailyYieldKwh, 45.78);
  assert.equal(result.entities.solarPower, "sensor.wechselrichter_wirkleistung");
  assert.equal(result.updatedAt, "2026-07-18T18:00:00.000Z");
});

test("leaves missing configured fields unmapped instead of guessing", () => {
  const result = mapHomeAssistant([entity("sensor.solar_power", 5000, "Solar Power", "W", "power")], map);
  assert.equal(result.solarKw, null);
  assert.equal(result.entities.solarPower, null);
  assert.equal(result.wallboxKw, null);
});

test("maps active lights, contacts, and configured home zone", () => {
  const states = [
    entity("zone.zuhause", 1, "Zuhause"),
    entity("light.wohnzimmer", "on", "Wohnzimmer"),
    entity("light.kueche", "off", "Küche"),
    entity("binary_sensor.tuer", "on", "Haustür", undefined, "door"),
    entity("binary_sensor.fenster", "off", "Fenster", undefined, "window"),
    entity("binary_sensor.bewegung", "on", "Bewegung", undefined, "motion"),
  ];
  const result = mapHomeState(states, map, {status:"live",updatedAt:"2026-07-18T18:00:00.000Z"});
  assert.equal(result.peopleHome, 1);
  assert.deepEqual(result.activeLights.map((item) => item.id), ["light.wohnzimmer"]);
  assert.deepEqual(result.openContacts.map((item) => item.id), ["binary_sensor.tuer"]);
  assert.equal(result.mappedContacts.length, 2);
});

test("classifies Home Assistant cache as live, stale, or offline", () => {
  const now = 100_000;
  assert.equal(homeAssistantDataStatus({states:null,lastSuccessAt:0,error:null},now), "offline");
  assert.equal(homeAssistantDataStatus({states:[],lastSuccessAt:90_000,error:null},now), "live");
  assert.equal(homeAssistantDataStatus({states:[],lastSuccessAt:90_000,error:"fetch failed"},now), "stale");
  assert.equal(homeAssistantDataStatus({states:[],lastSuccessAt:1,error:null},now), "stale");
});
