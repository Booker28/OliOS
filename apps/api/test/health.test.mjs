import assert from "node:assert/strict";
import test from "node:test";
import { authorizedHealthImport, HealthValidationError, healthSnapshot, mergeHealthImports, normalizeHealthImport } from "../src/health.mjs";

const now = new Date("2026-07-18T18:00:00.000Z");

test("normalizes native Health Auto Export metrics and workouts", () => {
  const result = normalizeHealthImport({data:{
    metrics:[
      {name:"step_count",data:[{qty:4000,date:"2026-07-18 10:00:00 +0200"},{qty:2500,date:"2026-07-18 18:00:00 +0200"}]},
      {name:"resting_heart_rate",data:[{qty:58,date:"2026-07-18 08:00:00 +0200"}]},
      {name:"active_energy",data:[{qty:300,date:"2026-07-18 18:00:00 +0200"}]},
      {name:"sleep_analysis",data:[{totalSleep:7.5,date:"2026-07-18"}]},
      {name:"weight_&_body_mass",data:[{qty:82.4,date:"2026-07-18 08:00:00 +0200"}]},
    ],
    workouts:[{id:"one",name:"Running",start:"2026-07-18 07:00:00 +0200",end:"2026-07-18 07:30:00 +0200",duration:1800,activeEnergyBurned:{qty:350}}],
  }},now);
  assert.equal(result.source,"Health Auto Export");
  assert.equal(result.steps,6500);
  assert.equal(result.restingHeartRate,58);
  assert.equal(result.activeEnergyKcal,300);
  assert.equal(result.sleepHours,7.5);
  assert.equal(result.weightKg,82.4);
  assert.equal(result.workouts[0].durationMinutes,30);
  assert.equal(result.workouts[0].activeEnergyKcal,350);
});

test("merges separate metrics and workout automations", () => {
  const metrics = normalizeHealthImport({steps:6500,activeEnergyKcal:300},now);
  const workout = normalizeHealthImport({workouts:[{type:"Cycling",durationMinutes:45}]},new Date("2026-07-18T19:00:00.000Z"));
  const firstImport = mergeHealthImports(null,metrics);
  const merged = mergeHealthImports(firstImport,workout);
  assert.equal(merged.steps,6500);
  assert.equal(merged.workouts.length,1);
  assert.equal(merged.updatedAt,"2026-07-18T19:00:00.000Z");
  assert.equal(merged.sync.metrics.updatedAt,"2026-07-18T18:00:00.000Z");
  assert.equal(merged.sync.workouts.updatedAt,"2026-07-18T19:00:00.000Z");
});

test("classifies imported health snapshots as imported or stale", () => {
  const raw = normalizeHealthImport({steps:6500},now);
  assert.equal(healthSnapshot(raw,now.getTime()).status,"imported");
  assert.equal(healthSnapshot(raw,now.getTime()+37*60*60*1000).status,"stale");
});

test("rejects malformed and empty health imports", () => {
  assert.throws(() => normalizeHealthImport({steps:-1},now),HealthValidationError);
  assert.throws(() => normalizeHealthImport({workouts:"invalid"},now),HealthValidationError);
  assert.throws(() => normalizeHealthImport({},now),HealthValidationError);
});

test("authenticates health imports with a timing-safe bearer token check", () => {
  assert.equal(authorizedHealthImport("Bearer local-secret","local-secret"),true);
  assert.equal(authorizedHealthImport("Bearer wrong-secret","local-secret"),false);
  assert.equal(authorizedHealthImport(undefined,"local-secret"),false);
  assert.equal(authorizedHealthImport("Bearer local-secret",""),false);
});
