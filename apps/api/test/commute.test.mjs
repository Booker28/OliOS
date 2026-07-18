import assert from "node:assert/strict";
import test from "node:test";
import { CommuteService, GoogleRoutesProvider, safePlaces, selectCommuteDirection } from "../src/commute.mjs";

const protectedPlaces={home:{address:"protected-home-value"},work:{address:"protected-work-value"}};
const route={routeStatus:"ok",normalDurationMinutes:30,currentDurationMinutes:38,delayMinutes:8,distanceKm:24.5,direction:"home_to_work",trafficState:"moderate"};

test("safe place responses never contain addresses, coordinates, or keys", () => {
  const safe=safePlaces({home:{address:"protected-home-value",coordinates:[1,2]},work:{address:"protected-work-value"},apiKey:"protected-key"});
  assert.deepEqual(safe.home,{label:"Home",configured:true,broadArea:null,addressHidden:true});
  const serialized=JSON.stringify(safe);
  for(const forbidden of ["protected-home-value","protected-work-value","coordinates","protected-key"])assert.equal(serialized.includes(forbidden),false);
});

test("Google provider derives traffic-aware route data through the provider abstraction", async () => {
  let request;
  const provider=new GoogleRoutesProvider({apiKey:"protected-key",fetchImpl:async(url,init)=>{
    request={url,init};return {ok:true,json:async()=>({routes:[{duration:"2280s",staticDuration:"1800s",distanceMeters:24500}]})};
  }});
  const result=await provider.route({origin:"protected-home-value",destination:"protected-work-value",direction:"home_to_work"});
  assert.equal(result.currentDurationMinutes,38);
  assert.equal(result.normalDurationMinutes,30);
  assert.equal(result.delayMinutes,8);
  assert.equal(result.trafficState,"moderate");
  assert.equal(request.url.includes("protected-home-value"),false);
  assert.equal(JSON.stringify(result).includes("protected-key"),false);
});

test("caches route requests for the configured refresh interval", async () => {
  let calls=0;let cache={};let now=Date.parse("2026-07-18T08:00:00.000Z");
  const provider={configured:true,route:async()=>{calls+=1;return route}};
  const service=new CommuteService({refreshMs:15*60*1000,now:()=>now,loadCache:async()=>cache,saveCache:async(next)=>{cache=next}});
  await service.snapshot({direction:"home_to_work",provider,places:protectedPlaces});
  now+=10*60*1000;
  const cached=await service.snapshot({direction:"home_to_work",provider,places:protectedPlaces});
  assert.equal(calls,1);
  assert.equal(cached.currentDurationMinutes,38);
});

test("retains the last successful route as stale when the provider fails", async () => {
  const previous={...route,updatedAt:"2026-07-18T08:00:00.000Z",freshness:"live"};
  const service=new CommuteService({refreshMs:10*60*1000,now:()=>Date.parse("2026-07-18T09:00:00.000Z"),loadCache:async()=>({home_to_work:previous})});
  const stale=await service.snapshot({direction:"home_to_work",provider:{configured:true,route:async()=>{throw Object.assign(new Error(),{category:"network"})}},places:protectedPlaces});
  assert.equal(stale.freshness,"stale");
  assert.equal(stale.currentDurationMinutes,38);
  assert.equal(stale.errorCategory,"network");
});

test("selects direction by confirmed home presence or conservative time default", () => {
  assert.equal(selectCommuteDirection({date:new Date(2026,6,18,8),presence:"home"}),"home_to_work");
  assert.equal(selectCommuteDirection({date:new Date(2026,6,18,8)}),"home_to_work");
  assert.equal(selectCommuteDirection({date:new Date(2026,6,18,18)}),"work_to_home");
  assert.equal(selectCommuteDirection({date:new Date(2026,6,18,18),presence:"away"}),"work_to_home");
});
