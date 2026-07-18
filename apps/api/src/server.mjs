import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import { buildBriefing, buildRecommendations } from "./intelligence.mjs";
import { authorizedHealthImport, HealthValidationError, healthSnapshot, mergeHealthImports, normalizeHealthImport, unavailableHealthSnapshot } from "./health.mjs";
import { buildHealthAutoExportDeepLink, buildSafeOnboardingConfig, detectLanIpv4 } from "./health-onboarding.mjs";
import { buildNovaContext, createNovaTools, NOVA_TOOL_DEFINITIONS, readNovaConfig, safeNovaConfig } from "./nova/index.mjs";
import { CommuteService, GoogleRoutesProvider, safePlaces, selectCommuteDirection } from "./commute.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
async function loadLocalEnv(){
  const candidates=[path.resolve(here,"../../../.env.local"),path.resolve(here,"../../../.env")];
  for(const file of candidates){try{const text=await fs.readFile(file,"utf8");for(const line of text.split(/\r?\n/)){const trimmed=line.trim();if(!trimmed||trimmed.startsWith("#"))continue;const index=trimmed.indexOf("=");if(index<1)continue;const key=trimmed.slice(0,index).trim();const value=trimmed.slice(index+1).trim().replace(/^['"]|['"]$/g,"");if(!process.env[key])process.env[key]=value;}break}catch{}}
}
await loadLocalEnv();
const { HomeAssistantConnector, homeAssistantDataStatus, mapCalendar, mapHomeAssistant, mapHomeState, mapVehicle, readEntityMap } = await import("./connectors.mjs");
const dataDir = path.resolve(here, "../data");
const healthPath = path.join(dataDir, "health-latest.json");
const healthOnboardingPath = path.join(dataDir, "health-onboarding.json");
const placesPath = path.join(dataDir, "places.json");
const commuteCachePath = path.join(dataDir, "commute-cache.json");
const PORT = Number(process.env.OLIOS_API_PORT || 8787);
const HEALTH_IMPORT_HOST = process.env.HEALTH_IMPORT_HOST || "0.0.0.0";
const HEALTH_IMPORT_PORT = Number(process.env.HEALTH_IMPORT_PORT || 8788);
const HEALTH_IMPORT_TOKEN = process.env.HEALTH_IMPORT_TOKEN || "";
const novaConfig = readNovaConfig(process.env);
const configuredCommuteRefresh = Number(process.env.COMMUTE_REFRESH_MINUTES||15);
const COMMUTE_REFRESH_MINUTES = Number.isFinite(configuredCommuteRefresh)?Math.max(1,configuredCommuteRefresh):15;
await fs.mkdir(dataDir,{recursive:true});
const ha = new HomeAssistantConnector({ url: process.env.HA_URL, token: process.env.HA_TOKEN });
let cache = { at:0, states:null, error:null, lastSuccessAt:0 };

async function haSnapshot(){
  const now=Date.now();
  if (cache.states && now-cache.at < 15000) return {states:cache.states,status:homeAssistantDataStatus(cache,now),updatedAt:new Date(cache.lastSuccessAt).toISOString()};
  try { const states=await ha.states(); cache={at:now,states,error:null,lastSuccessAt:now}; return {states,status:"live",updatedAt:new Date(now).toISOString()}; }
  catch(error){ cache={...cache,at:now,error:error instanceof Error?error.message:String(error)}; return {states:cache.states,status:homeAssistantDataStatus(cache,now),updatedAt:cache.lastSuccessAt?new Date(cache.lastSuccessAt).toISOString():null}; }
}
async function health(){
  try { return healthSnapshot(JSON.parse(await fs.readFile(healthPath,"utf8"))); }
  catch { return unavailableHealthSnapshot(); }
}
async function places(){
  let local={};try{local=JSON.parse(await fs.readFile(placesPath,"utf8"))}catch{}
  return {
    home:{address:local.homeAddress||process.env.HOME_ADDRESS||null,broadArea:local.homeArea||process.env.HOME_AREA||null},
    work:{address:local.workAddress||process.env.WORK_ADDRESS||null,broadArea:local.workArea||process.env.WORK_AREA||null},
  };
}
const commuteService=new CommuteService({
  refreshMs:COMMUTE_REFRESH_MINUTES*60_000,
  loadCache:async()=>{try{return JSON.parse(await fs.readFile(commuteCachePath,"utf8"))}catch{return {}}},
  saveCache:async(cache)=>fs.writeFile(commuteCachePath,JSON.stringify(cache,null,2),{mode:0o600}),
});
async function commute(){
  const protectedPlaces=await places();
  const providerName=(process.env.COMMUTE_PROVIDER||"").toLowerCase();
  const provider=providerName==="google"||providerName==="google_routes"?new GoogleRoutesProvider({apiKey:process.env.GOOGLE_MAPS_API_KEY}):null;
  const homeToWork=await commuteService.snapshot({direction:"home_to_work",provider,places:protectedPlaces});
  const workToHome=await commuteService.snapshot({direction:"work_to_home",provider,places:protectedPlaces});
  return {places:safePlaces(protectedPlaces),provider:{configured:Boolean(provider?.configured),name:provider?"google_routes":providerName||null},refreshMinutes:COMMUTE_REFRESH_MINUTES,defaultDirection:selectCommuteDirection(),routes:{home_to_work:homeToWork,work_to_home:workToHome}};
}
const homeAssistantAddress=(()=>{try{return new URL(process.env.HA_URL).hostname}catch{return null}})();
async function healthOnboardingNetwork(){
  let override=null;try{override=JSON.parse(await fs.readFile(healthOnboardingPath,"utf8")).lanIp||null}catch{}
  return detectLanIpv4(undefined,{override,excludedAddresses:homeAssistantAddress?[homeAssistantAddress]:[]});
}
async function healthOnboarding(){
  return buildSafeOnboardingConfig({network:await healthOnboardingNetwork(),port:HEALTH_IMPORT_PORT,token:HEALTH_IMPORT_TOKEN,health:await health()});
}
async function healthDeepLink(type){
  const network=await healthOnboardingNetwork();
  return buildHealthAutoExportDeepLink({type,lanIp:network.address,port:HEALTH_IMPORT_PORT,token:HEALTH_IMPORT_TOKEN});
}
async function weather(){
  try { const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude=48.278&longitude=11.844&current=temperature_2m,weather_code,precipitation_probability,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FBerlin&forecast_days=1",{signal:AbortSignal.timeout(6000)}); if(!r.ok)throw new Error(); const d=await r.json(); return {status:"live",source:"Open-Meteo",updatedAt:new Date().toISOString(),temperature:d.current?.temperature_2m??null,weatherCode:d.current?.weather_code??null,precipitationProbability:d.current?.precipitation_probability??null,windSpeed:d.current?.wind_speed_10m??null,max:d.daily?.temperature_2m_max?.[0]??null,min:d.daily?.temperature_2m_min?.[0]??null}; }
  catch { return {status:"offline",source:"Open-Meteo",updatedAt:null,temperature:null,weatherCode:null,precipitationProbability:null,windSpeed:null,max:null,min:null}; }
}
const json=(res,status,data)=>{res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(data));};
const body=async(req)=>{let s="";for await(const c of req){s+=c;if(s.length>1_000_000)throw new Error("Payload too large");}return s?JSON.parse(s):{};};
async function importHealth(req,res){
  if(!HEALTH_IMPORT_TOKEN)return json(res,503,{error:"Health import authentication is not configured"});
  if(!authorizedHealthImport(req.headers.authorization,HEALTH_IMPORT_TOKEN))return json(res,401,{error:"Unauthorized"});
  try{
    const incoming=normalizeHealthImport(await body(req));
    let previous=null;try{previous=JSON.parse(await fs.readFile(healthPath,"utf8"))}catch{}
    const normalized=mergeHealthImports(previous,incoming);
    await fs.writeFile(healthPath,JSON.stringify(normalized,null,2),{mode:0o600});
    return json(res,200,{ok:true,health:healthSnapshot(normalized)});
  }catch(error){if(error instanceof HealthValidationError||error instanceof SyntaxError)return json(res,400,{error:error.message});throw error}
}
async function snapshot(){
  const map=await readEntityMap(); const haData=await haSnapshot(); const states=haData.states;
  const energy=states?mapHomeAssistant(states,map,haData):{status:"offline",source:"Home Assistant",updatedAt:null,solarKw:null,homeKw:null,gridKw:null,batteryPercent:null,batteryKw:null,wallboxKw:null,dailyYieldKwh:null,selfSufficiencyPercent:null,entities:{solarPower:null,homePower:null,gridPower:null,batterySoc:null,batteryPower:null,wallboxPower:null,dailyYield:null},error:cache.error||"Not configured"};
  const home=states?mapHomeState(states,map,haData):{status:"offline",source:"Home Assistant",updatedAt:null,peopleHome:null,homeZone:map.homeZone||"zone.zuhause",activeLights:[],openContacts:[],mappedContacts:[],unavailableEntities:null,totalEntities:null,error:cache.error||"Not configured"};
  const vehicle=states?mapVehicle(states,map,haData):{status:"offline",source:"Home Assistant",updatedAt:null,batteryPercent:null,electricRangeKm:null,odometerKm:null,chargingStatus:null,charging:false,chargingPowerKw:null,remainingChargingMinutes:null,cableConnected:null,lockState:null,doorsOpen:null,windowsOpen:null,climateState:null,locationAvailable:false,entities:{},error:cache.error||"Not configured"};
  if(cache.error){energy.error=cache.error;home.error=cache.error;vehicle.error=cache.error}
  const calendar=states?mapCalendar(states):[]; const [w,h,c]=await Promise.all([weather(),health(),commute()]); const recommendations=buildRecommendations({energy,home,weather:w,health:h});
  return {energy,home,vehicle,calendar,weather:w,health:h,commute:c,recommendations,briefing:buildBriefing({energy,home,weather:w,calendar,recommendations})};
}
async function novaContext(){
  const current=await snapshot();
  return buildNovaContext({...current,localTime:new Date()});
}
const novaTools=createNovaTools({getContext:novaContext});
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||"/",`http://${req.headers.host||"localhost"}`);
    if(url.pathname==="/api/status") return json(res,200,{status:"online",version:"0.7.0",homeAssistant:{configured:ha.configured,connected:Boolean(cache.states)&&!cache.error,dataStatus:homeAssistantDataStatus(cache),updatedAt:cache.lastSuccessAt?new Date(cache.lastSuccessAt).toISOString():null,error:cache.error},appleHealth:(await health()).status,nova:safeNovaConfig(novaConfig),time:new Date().toISOString()});
    if(url.pathname==="/api/nova/status") return json(res,200,{...safeNovaConfig(novaConfig),tools:NOVA_TOOL_DEFINITIONS.map(({name,access})=>({name,access}))});
    if(url.pathname==="/api/places"&&req.method==="GET")return json(res,200,safePlaces(await places()));
    if(url.pathname==="/api/places"&&req.method==="POST"){const data=await body(req);const current=await places();const next={homeAddress:typeof data.homeAddress==="string"?data.homeAddress.trim():current.home.address,workAddress:typeof data.workAddress==="string"?data.workAddress.trim():current.work.address,homeArea:typeof data.homeArea==="string"?data.homeArea.trim():current.home.broadArea,workArea:typeof data.workArea==="string"?data.workArea.trim():current.work.broadArea};await fs.writeFile(placesPath,JSON.stringify(next,null,2),{mode:0o600});await fs.writeFile(commuteCachePath,"{}\n",{mode:0o600});return json(res,200,safePlaces(await places()))}
    if(url.pathname==="/api/commute")return json(res,200,await commute());
    if(url.pathname==="/api/dashboard") return json(res,200,await snapshot());
    if(url.pathname==="/api/energy") return json(res,200,(await snapshot()).energy);
    if(url.pathname==="/api/home") return json(res,200,(await snapshot()).home);
    if(url.pathname==="/api/weather") return json(res,200,await weather());
    if(url.pathname==="/api/health") return json(res,200,await health());
    if(url.pathname==="/api/mobility") return json(res,200,(await snapshot()).vehicle);
    if(url.pathname==="/api/health/onboarding"&&req.method==="GET")return json(res,200,await healthOnboarding());
    if(url.pathname==="/api/health/onboarding/network"&&req.method==="POST"){try{const data=await body(req);const network=detectLanIpv4(undefined,{override:data.lanIp||undefined,excludedAddresses:homeAssistantAddress?[homeAssistantAddress]:[]});await fs.writeFile(healthOnboardingPath,JSON.stringify({lanIp:network.source==="override"?network.address:null},null,2),{mode:0o600});return json(res,200,await healthOnboarding())}catch(error){return json(res,400,{error:error instanceof Error?error.message:String(error)})}}
    if(url.pathname==="/api/health/onboarding/qr"&&req.method==="GET"){try{const type=url.searchParams.get("type");const svg=await QRCode.toString(await healthDeepLink(type),{type:"svg",errorCorrectionLevel:"M",margin:2,color:{dark:"#07131c",light:"#effaff"}});res.writeHead(200,{"Content-Type":"image/svg+xml; charset=utf-8","Cache-Control":"no-store","Content-Security-Policy":"default-src 'none'"});return res.end(svg)}catch(error){return json(res,400,{error:error instanceof Error?error.message:String(error)})}}
    if(url.pathname==="/api/health/onboarding/open"&&req.method==="GET"){try{res.writeHead(302,{Location:await healthDeepLink(url.searchParams.get("type")),"Cache-Control":"no-store"});return res.end()}catch(error){return json(res,400,{error:error instanceof Error?error.message:String(error)})}}
    if(url.pathname==="/api/health/import" && req.method==="POST")return importHealth(req,res);
    if(url.pathname==="/api/home/service" && req.method==="POST"){const d=await body(req);if(!d.domain||!d.service) return json(res,400,{error:"domain and service required"});return json(res,200,{ok:true,result:await ha.callService(d.domain,d.service,d.data||{})});}
    return json(res,404,{error:"Not found"});
  }catch(error){return json(res,500,{error:error instanceof Error?error.message:String(error)});}
});
server.listen(PORT,"127.0.0.1",()=>console.log(`OliOS API v0.7 listening on http://127.0.0.1:${PORT}`));
if(HEALTH_IMPORT_TOKEN){
  const healthImportServer=http.createServer(async(req,res)=>{
    try{const url=new URL(req.url||"/",`http://${req.headers.host||"localhost"}`);if(url.pathname==="/api/health/import"&&req.method==="POST")return importHealth(req,res);return json(res,404,{error:"Not found"})}
    catch(error){return json(res,500,{error:error instanceof Error?error.message:String(error)})}
  });
  healthImportServer.listen(HEALTH_IMPORT_PORT,HEALTH_IMPORT_HOST,()=>console.log(`OliOS Health import listening on http://${HEALTH_IMPORT_HOST}:${HEALTH_IMPORT_PORT}`));
}
