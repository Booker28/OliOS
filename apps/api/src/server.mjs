import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildBriefing, buildRecommendations } from "./intelligence.mjs";
import { authorizedHealthImport, HealthValidationError, healthSnapshot, mergeHealthImports, normalizeHealthImport, unavailableHealthSnapshot } from "./health.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
async function loadLocalEnv(){
  const candidates=[path.resolve(here,"../../../.env.local"),path.resolve(here,"../../../.env")];
  for(const file of candidates){try{const text=await fs.readFile(file,"utf8");for(const line of text.split(/\r?\n/)){const trimmed=line.trim();if(!trimmed||trimmed.startsWith("#"))continue;const index=trimmed.indexOf("=");if(index<1)continue;const key=trimmed.slice(0,index).trim();const value=trimmed.slice(index+1).trim().replace(/^['"]|['"]$/g,"");if(!process.env[key])process.env[key]=value;}break}catch{}}
}
await loadLocalEnv();
const { HomeAssistantConnector, homeAssistantDataStatus, mapCalendar, mapHomeAssistant, mapHomeState, readEntityMap } = await import("./connectors.mjs");
const dataDir = path.resolve(here, "../data");
const healthPath = path.join(dataDir, "health-latest.json");
const PORT = Number(process.env.OLIOS_API_PORT || 8787);
const HEALTH_IMPORT_HOST = process.env.HEALTH_IMPORT_HOST || "0.0.0.0";
const HEALTH_IMPORT_PORT = Number(process.env.HEALTH_IMPORT_PORT || 8788);
const HEALTH_IMPORT_TOKEN = process.env.HEALTH_IMPORT_TOKEN || "";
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
  if(cache.error){energy.error=cache.error;home.error=cache.error}
  const calendar=states?mapCalendar(states):[]; const w=await weather(); const h=await health(); const recommendations=buildRecommendations({energy,home,weather:w,health:h});
  return {energy,home,calendar,weather:w,health:h,recommendations,briefing:buildBriefing({energy,home,weather:w,calendar,recommendations})};
}
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||"/",`http://${req.headers.host||"localhost"}`);
    if(url.pathname==="/api/status") return json(res,200,{status:"online",version:"0.7.0",homeAssistant:{configured:ha.configured,connected:Boolean(cache.states)&&!cache.error,dataStatus:homeAssistantDataStatus(cache),updatedAt:cache.lastSuccessAt?new Date(cache.lastSuccessAt).toISOString():null,error:cache.error},appleHealth:(await health()).status,time:new Date().toISOString()});
    if(url.pathname==="/api/dashboard") return json(res,200,await snapshot());
    if(url.pathname==="/api/energy") return json(res,200,(await snapshot()).energy);
    if(url.pathname==="/api/home") return json(res,200,(await snapshot()).home);
    if(url.pathname==="/api/weather") return json(res,200,await weather());
    if(url.pathname==="/api/health") return json(res,200,await health());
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
