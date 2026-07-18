import assert from "node:assert/strict";
import test from "node:test";
import { homeAssistantDataStatus, mapHomeAssistant, mapHomeState, mapVehicle } from "../src/connectors.mjs";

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

const vehicleMap = {vehicle:{
  batterySoc:["sensor.audi_battery"], electricRange:["sensor.audi_range"], odometer:["sensor.audi_odometer"],
  chargingStatus:["sensor.audi_charging_status"], charging:["binary_sensor.audi_charging"], chargingPower:["sensor.audi_charging_power"],
  chargingCable:["binary_sensor.audi_cable"], lockState:["lock.audi"], doorsOpen:["binary_sensor.audi_doors"],
  windowsOpen:["binary_sensor.audi_windows"], climateState:["climate.audi"], connectionStatus:["binary_sensor.audi_connection"],
  lastUpdate:["sensor.audi_last_update"], location:["device_tracker.audi"],
}};

test("maps only exact configured Audi entities and never exposes location", () => {
  const states=[
    entity("sensor.audi_battery",64,"Battery","%","battery"),
    entity("sensor.other_vehicle_battery",99,"Wrong battery","%","battery"),
    entity("sensor.audi_range",384,"Range","km"),
    entity("sensor.audi_odometer",18266,"Odometer","km"),
    entity("sensor.audi_charging_status","notReadyForCharging","Charging"),
    entity("binary_sensor.audi_charging","off","Charging"),
    entity("sensor.audi_charging_power",0,"Power","kW"),
    entity("binary_sensor.audi_cable","off","Cable"),
    entity("lock.audi","locked","Lock"),
    entity("binary_sensor.audi_doors","off","Doors"),
    entity("binary_sensor.audi_windows","off","Windows"),
    entity("climate.audi","off","Climate"),
    entity("binary_sensor.audi_connection","standby","Connection"),
    entity("sensor.audi_last_update","2026-07-18T18:00:00.000Z","Updated"),
    entity("device_tracker.audi","home","Location"),
  ];
  const result=mapVehicle(states,vehicleMap,{status:"live"},Date.parse("2026-07-18T19:00:00.000Z"));
  assert.equal(result.status,"live");
  assert.equal(result.batteryPercent,64);
  assert.equal(result.electricRangeKm,384);
  assert.equal(result.odometerKm,18266);
  assert.equal(result.charging,false);
  assert.equal(result.lockState,"locked");
  assert.equal(result.locationAvailable,true);
  assert.equal("location" in result,false);
  assert.equal(JSON.stringify(result).includes("\"home\""),false);
});

test("classifies vehicle data as stale or offline without inventing values", () => {
  const old=[entity("binary_sensor.audi_connection","online"),entity("sensor.audi_last_update","2026-07-18T10:00:00.000Z")];
  assert.equal(mapVehicle(old,vehicleMap,{status:"live"},Date.parse("2026-07-18T19:00:00.000Z")).status,"stale");
  const offline=mapVehicle([],vehicleMap,{status:"offline"},Date.parse("2026-07-18T19:00:00.000Z"));
  assert.equal(offline.status,"offline");
  assert.equal(offline.batteryPercent,null);
  assert.equal(offline.remainingChargingMinutes,null);
});
