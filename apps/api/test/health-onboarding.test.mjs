import assert from "node:assert/strict";
import test from "node:test";
import { buildHealthAutoExportDeepLink, buildSafeOnboardingConfig, detectLanIpv4, HEALTH_METRICS, maskToken } from "../src/health-onboarding.mjs";

const token="local-test-secret";
const parse=(type)=>{
  const link=buildHealthAutoExportDeepLink({type,lanIp:"192.168.1.20",port:8788,token});
  const query=link.slice(link.indexOf("?")+1);
  return {link,params:new URLSearchParams(query)};
};

test("generates encoded metrics automation with the documented parameters", () => {
  const {link,params}=parse("metrics");
  assert.ok(link.startsWith("com.HealthExport://automation?"));
  assert.equal(params.get("datatype"),"healthMetrics");
  assert.equal(params.get("format"),"json");
  assert.equal(params.get("exportversion"),"v2");
  assert.equal(params.get("period"),"today");
  assert.equal(params.get("syncinterval"),"hours");
  assert.equal(params.get("syncquantity"),"1");
  assert.equal(params.get("aggregatedata"),"true");
  assert.equal(params.get("aggregatesleep"),"true");
  assert.equal(params.get("metrics"),HEALTH_METRICS.join(","));
  assert.equal(params.get("headers"),`Authorization,Bearer ${token}`);
  assert.match(link,/headers=Authorization%2CBearer\+/);
});

test("generates a separate workouts automation", () => {
  const {params}=parse("workouts");
  assert.equal(params.get("datatype"),"workouts");
  assert.equal(params.get("includeroutes"),"false");
  assert.equal(params.get("includeworkoutmetadata"),"true");
  assert.equal(params.get("workoutsmetadatainterval"),"minutes");
  assert.equal(params.has("metrics"),false);
});

test("detects a private physical LAN IP, supports override, and excludes HA", () => {
  const interfaces={
    lo0:[{family:"IPv4",address:"127.0.0.1",internal:true}],
    docker0:[{family:"IPv4",address:"172.17.0.1",internal:false}],
    utun3:[{family:"IPv4",address:"10.0.0.2",internal:false}],
    en0:[{family:"IPv4",address:"192.168.1.20",internal:false}],
  };
  assert.deepEqual(detectLanIpv4(interfaces),{address:"192.168.1.20",source:"detected",interface:"en0"});
  assert.deepEqual(detectLanIpv4(interfaces,{override:"192.168.1.44"}),{address:"192.168.1.44",source:"override"});
  assert.throws(()=>detectLanIpv4(interfaces,{override:"192.168.1.131",excludedAddresses:["192.168.1.131"]}),/private Mac mini/);
});

test("masks secrets and keeps safe configuration free of token and deep links", () => {
  const health={status:"imported",updatedAt:"2026-07-18T18:00:00.000Z",sync:{
    metrics:{status:"valid",updatedAt:"2026-07-18T18:00:00.000Z",sampleAt:"2026-07-18T17:00:00.000Z"},
    workouts:{status:"valid",updatedAt:"2026-07-18T18:05:00.000Z",sampleAt:"2026-07-18T16:00:00.000Z"},
  }};
  const safe=buildSafeOnboardingConfig({network:{address:"192.168.1.20",source:"detected"},port:8788,token,health});
  const serialized=JSON.stringify(safe);
  assert.equal(maskToken(token),"••••••••");
  assert.equal(safe.connection.fullyConnected,true);
  assert.equal(safe.connection.metrics.status,"valid");
  assert.equal(safe.connection.workouts.status,"valid");
  assert.equal(serialized.includes(token),false);
  assert.equal(serialized.includes("com.HealthExport"),false);
  assert.equal(serialized.includes("Authorization"),false);
});

test("does not mark Health fully connected for workouts-only delivery", () => {
  const safe=buildSafeOnboardingConfig({network:{address:"192.168.1.20",source:"detected"},port:8788,token,health:{
    status:"imported",updatedAt:"2026-07-18T18:00:00.000Z",sync:{metrics:null,workouts:{status:"valid",updatedAt:"2026-07-18T18:00:00.000Z",sampleAt:null}},
  }});
  assert.equal(safe.connection.fullyConnected,false);
  assert.equal(safe.connection.status,"waiting");
  assert.equal(safe.connection.workouts.status,"valid");
});
