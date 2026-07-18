import assert from "node:assert/strict";
import test from "node:test";
import { buildNovaContext, createNovaTools, NOVA_FIRST_RUN_GREETING, NOVA_TOOL_DEFINITIONS, readNovaConfig, safeNovaConfig } from "../src/nova/index.mjs";

test("validates NOVA configuration without exposing credentials", () => {
  const missing=readNovaConfig({});
  assert.equal(missing.configured,false);
  assert.equal(missing.available,false);
  assert.equal(missing.errorCategory,"missing_api_key");
  const config=readNovaConfig({OPENAI_API_KEY:"secret",OPENAI_TEXT_MODEL:"text-model",OPENAI_REALTIME_MODEL:"realtime-model",OPENAI_VOICE:"voice"});
  const safe=safeNovaConfig(config);
  assert.equal(safe.configured,true);
  assert.equal(safe.textConfigured,true);
  assert.equal(safe.realtimeConfigured,true);
  assert.equal(safe.voiceConfigured,true);
  assert.equal(JSON.stringify(safe).includes("secret"),false);
  assert.equal("credentials" in safe,false);
});

test("builds a compact context without entities, location, history, or secrets", () => {
  const context=buildNovaContext({
    localTime:new Date("2026-07-18T20:00:00.000Z"),
    home:{status:"live",updatedAt:"now",peopleHome:2,activeLights:[{id:"light.secret"}],openContacts:[],mappedContacts:[{id:"raw"}]},
    energy:{status:"live",updatedAt:"now",homeKw:1,solarKw:2,gridKw:-1,batteryPercent:80,dailyYieldKwh:12,entities:{solarPower:"sensor.raw"}},
    health:{status:"imported",updatedAt:"now",sampleAt:"sample",steps:5000,restingHeartRate:55,activeEnergyKcal:300,sleepHours:7,weightKg:80,workouts:[{type:"Private workout"}],sync:{metrics:{}}},
    vehicle:{status:"live",updatedAt:"now",batteryPercent:64,electricRangeKm:384,charging:false,chargingPowerKw:0,odometerKm:18266,doorsOpen:false,windowsOpen:false,lockState:"locked",climateState:"off",location:"precise",locationAvailable:true,entities:{location:"device_tracker.raw"}},
    commute:{defaultDirection:"home_to_work",routes:{home_to_work:{direction:"home_to_work",currentDurationMinutes:38,normalDurationMinutes:30,delayMinutes:8,distanceKm:24.5,trafficState:"moderate",freshness:"live",updatedAt:"now"}}},
    credentials:{apiKey:"secret"},
  });
  assert.equal(context.home.activeLights,1);
  assert.equal(context.health.workoutCount,1);
  assert.equal(context.mobility.electricRangeKm,384);
  assert.deepEqual(context.commute.homeToWork,{origin:"home",destination:"work",durationMinutes:38,normalDurationMinutes:30,delayMinutes:8,distanceKm:24.5,trafficState:"moderate",freshness:"live",updatedAt:"now"});
  const serialized=JSON.stringify(context);
  for(const forbidden of ["light.secret","sensor.raw","Private workout","precise","device_tracker","apiKey","secret"]){
    assert.equal(serialized.includes(forbidden),false);
  }
});

test("defines and executes read-only NOVA tools against sanitized context", async () => {
  assert.deepEqual(NOVA_TOOL_DEFINITIONS.map((tool)=>tool.name),[
    "get_energy_status","get_home_status","get_health_summary","get_vehicle_status","get_commute_status","get_current_time",
  ]);
  assert.ok(NOVA_TOOL_DEFINITIONS.every((tool)=>tool.access==="read_only"));
  const context={energy:{solarKw:2},home:{peopleHome:1},health:{steps:10},mobility:{batteryPercent:50},commute:{homeToWork:{durationMinutes:38}}};
  const tools=createNovaTools({getContext:async()=>context,now:()=>new Date("2026-07-18T20:00:00.000Z")});
  assert.deepEqual(await tools.get_energy_status(),context.energy);
  assert.deepEqual(await tools.get_vehicle_status(),context.mobility);
  assert.deepEqual(await tools.get_commute_status(),context.commute);
  assert.deepEqual(await tools.get_current_time(),{localTime:"2026-07-18T20:00:00.000Z"});
});

test("stores the NOVA first-run greeting without triggering it", () => {
  assert.equal(NOVA_FIRST_RUN_GREETING,"Hallo Oli.\nIch bin NOVA.\nSchön, dass wir beginnen.");
});
