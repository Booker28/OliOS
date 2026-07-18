import assert from "node:assert/strict";
import test from "node:test";
import { buildRecommendations } from "../src/intelligence.mjs";

test("does not generate generic or stale-data recommendations", () => {
  const recommendations = buildRecommendations({
    energy:{status:"stale",solarKw:10,homeKw:1,gridKw:3,batteryPercent:10,dailyYieldKwh:50},
    home:{status:"stale",openContacts:[{}],activeLights:new Array(10).fill({})},
    weather:{status:"offline",precipitationProbability:100},
    health:{status:"stale",steps:100,updatedAt:new Date().toISOString()},
  });
  assert.deepEqual(recommendations,[]);
});
