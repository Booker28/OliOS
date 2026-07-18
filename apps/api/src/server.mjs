import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildBriefing, buildRecommendations } from "./intelligence.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
async function loadLocalEnv(){
  const candidates=[path.resolve(here,"../../../.env.local"),path.resolve(here,"../../../.env")];
  for(const file of candidates){try{const text=await fs.readFile(file,"utf8");for(const line of text.split(/\r?\n/)){const trimmed=line.trim();if(!trimmed||trimmed.startsWith("#"))continue;const index=trimmed.indexOf("=");if(index<1)continue;const key=trimmed.slice(0,index).trim();const value=trimmed.slice(index+1).trim().replace(/^['"]|['"]$/g,"");if(!process.env[key])process.env[key]=value;}break}catch{}}
}
await loadLocalEnv();
const { HomeAssistantConnector, mapCalendar, mapHomeAssistant, mapHomeState, readEntityMap } = await import("./connectors.mjs");
const dataDir = path.resolve(here, "../data");
const healthPath = path.join(dataDir, "health-latest.json");
const PORT = Number(process.env.OLIOS_API_PORT || 8787);
await fs.mkdir(dataDir,{recursive:true});
const ha = new HomeAssistantConnector({ url: process.env.HA_URL, token: process.env.HA_TOKEN });
let cache = { at:0, states:null, error:null };

async function haStates(){
  if (cache.states && Date.now()-cache.at < 15000) return cache.states;
  try { const states=await ha.states(); cache={at:Date.now(),states,error:null}; return states; }
  catch(error){ cache={at:Date.now(),states:null,error:error instanceof Error?error.message:String(error)}; throw error; }
}
async function health(){
  try { const raw=JSON.parse(await fs.readFile(healthPath,"utf8")); return {status:"live",source:raw.source||"Apple Health import",updatedAt:raw.updatedAt||new Date().toISOString(),steps:num(raw.steps),restingHeartRate:num(raw.restingHeartRate),sleepHours:num(raw.sleepHours),activeEnergyKcal:num(raw.activeEnergyKcal),weightKg:num(raw.weightKg)}; }
  catch { return {status:"not_connected",source:"Apple Health",updatedAt:null,steps:null,restingHeartRate:null,sleepHours:null,activeEnergyKcal:null,weightKg:null}; }
}
const num=(v)=>Number.isFinite(Number(v))?Number(v):null;
async function weather(){
  try { const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude=48.278&longitude=11.844&current=temperature_2m,weather_code,precipitation_probability,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min&timezone=Europe%2FBerlin&forecast_days=1",{signal:AbortSignal.timeout(6000)}); if(!r.ok)throw new Error(); const d=await r.json(); return {status:"live",source:"Open-Meteo",updatedAt:new Date().toISOString(),temperature:d.current?.temperature_2m??null,weatherCode:d.current?.weather_code??null,precipitationProbability:d.current?.precipitation_probability??null,windSpeed:d.current?.wind_speed_10m??null,max:d.daily?.temperature_2m_max?.[0]??null,min:d.daily?.temperature_2m_min?.[0]??null}; }
  catch { return {status:"offline",source:"Open-Meteo",updatedAt:null,temperature:null,weatherCode:null,precipitationProbability:null,windSpeed:null,max:null,min:null}; }
}
const json=(res,status,data)=>{res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(data));};
const body=async(req)=>{let s="";for await(const c of req){s+=c;if(s.length>1_000_000)throw new Error("Payload too large");}return s?JSON.parse(s):{};};
async function snapshot(){
  const map=await readEntityMap(); let states=null; try{states=await haStates();}catch{}
  const energy=states?mapHomeAssistant(states,map):{status:"offline",source:"Home Assistant",updatedAt:null,solarKw:null,homeKw:null,gridKw:null,batteryPercent:null,batteryKw:null,wallboxKw:null,dailyYieldKwh:null,selfSufficiencyPercent:null,entities:{},error:cache.error||"Not configured"};
  const home=states?mapHomeState(states,map):{status:"offline",source:"Home Assistant",updatedAt:null,peopleHome:null,homeZone:map.homeZone||"zone.zuhause",activeLights:[],openContacts:[],unavailableEntities:null,totalEntities:null,error:cache.error||"Not configured"};
  const calendar=states?mapCalendar(states):[]; const w=await weather(); const h=await health(); const recommendations=buildRecommendations({energy,home,weather:w,health:h});
  return {energy,home,calendar,weather:w,health:h,recommendations,briefing:buildBriefing({energy,home,weather:w,calendar,recommendations})};
}
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url||"/",`http://${req.headers.host||"localhost"}`);
    if(url.pathname==="/api/status") return json(res,200,{status:"online",version:"0.7.0",homeAssistant:{configured:ha.configured,connected:Boolean(cache.states),error:cache.error},appleHealth:(await health()).status,time:new Date().toISOString()});
    if(url.pathname==="/api/dashboard") return json(res,200,await snapshot());
    if(url.pathname==="/api/energy") return json(res,200,(await snapshot()).energy);
    if(url.pathname==="/api/home") return json(res,200,(await snapshot()).home);
    if(url.pathname==="/api/weather") return json(res,200,await weather());
    if(url.pathname==="/api/health") return json(res,200,await health());
    if(url.pathname==="/api/health/import" && req.method==="POST"){const d=await body(req);await fs.writeFile(healthPath,JSON.stringify({...d,source:d.source||"Apple Health / iOS Shortcut",updatedAt:new Date().toISOString()},null,2));return json(res,200,{ok:true,health:await health()});}
    if(url.pathname==="/api/home/service" && req.method==="POST"){const d=await body(req);if(!d.domain||!d.service) return json(res,400,{error:"domain and service required"});return json(res,200,{ok:true,result:await ha.callService(d.domain,d.service,d.data||{})});}
    return json(res,404,{error:"Not found"});
  }catch(error){return json(res,500,{error:error instanceof Error?error.message:String(error)});}
});
server.listen(PORT,"127.0.0.1",()=>console.log(`OliOS API v0.7 listening on http://127.0.0.1:${PORT}`));
