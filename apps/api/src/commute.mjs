const GOOGLE_ROUTES_URL="https://routes.googleapis.com/directions/v2:computeRoutes";
export const COMMUTE_DIRECTIONS=["home_to_work","work_to_home"];

const seconds=(value)=>{
  const parsed=Number.parseFloat(String(value||"").replace(/s$/,""));
  return Number.isFinite(parsed)?parsed:null;
};
const minutes=(value)=>value===null?null:Math.max(0,Math.round(value/60));
const trafficState=(delay)=>delay===null?"unavailable":delay<=2?"clear":delay<=10?"moderate":"heavy";

export class GoogleRoutesProvider {
  id="google_routes";
  constructor({apiKey,fetchImpl=fetch,timeoutMs=8000}={}){this.apiKey=apiKey||"";this.fetchImpl=fetchImpl;this.timeoutMs=timeoutMs}
  get configured(){return Boolean(this.apiKey)}
  async route({origin,destination,direction}){
    if(!this.configured)throw new CommuteProviderError("not_configured");
    let response;
    try{
      response=await this.fetchImpl(GOOGLE_ROUTES_URL,{
        method:"POST",
        headers:{"Content-Type":"application/json","X-Goog-Api-Key":this.apiKey,"X-Goog-FieldMask":"routes.duration,routes.staticDuration,routes.distanceMeters"},
        body:JSON.stringify({origin:{address:origin},destination:{address:destination},travelMode:"DRIVE",routingPreference:"TRAFFIC_AWARE"}),
        signal:AbortSignal.timeout(this.timeoutMs),
      });
    }catch{throw new CommuteProviderError("network")}
    if(!response.ok)throw new CommuteProviderError(response.status===401||response.status===403?"authentication":"upstream");
    let payload;try{payload=await response.json()}catch{throw new CommuteProviderError("invalid_response")}
    const route=payload?.routes?.[0];
    const current=seconds(route?.duration);const normal=seconds(route?.staticDuration);
    if(current===null||normal===null)throw new CommuteProviderError("no_route");
    const currentDurationMinutes=minutes(current);const normalDurationMinutes=minutes(normal);
    const delayMinutes=Math.max(0,currentDurationMinutes-normalDurationMinutes);
    return {routeStatus:"ok",normalDurationMinutes,currentDurationMinutes,delayMinutes,distanceKm:Number.isFinite(route.distanceMeters)?Math.round(route.distanceMeters/100)/10:null,direction,trafficState:trafficState(delayMinutes)};
  }
}

export class CommuteProviderError extends Error {
  constructor(category){super("Commute provider unavailable");this.name="CommuteProviderError";this.category=category}
}

export class CommuteService {
  constructor({refreshMs=15*60*1000,now=()=>Date.now(),loadCache=async()=>({}),saveCache=async()=>{}}={}){
    this.refreshMs=Math.max(60_000,refreshMs);this.now=now;this.loadCache=loadCache;this.saveCache=saveCache;
  }
  async snapshot({direction,provider,places}){
    if(!COMMUTE_DIRECTIONS.includes(direction))throw new TypeError("Invalid commute direction");
    const origin=direction==="home_to_work"?places.home.address:places.work.address;
    const destination=direction==="home_to_work"?places.work.address:places.home.address;
    const cache=await this.loadCache();const previous=cache?.[direction]||null;
    const age=previous?.updatedAt?this.now()-new Date(previous.updatedAt).getTime():Infinity;
    if(previous&&age<=this.refreshMs)return {...previous,freshness:"live"};
    if(!origin||!destination||!provider?.configured)return unavailable(direction);
    try{
      const route=await provider.route({origin,destination,direction});
      const live={...route,updatedAt:new Date(this.now()).toISOString(),freshness:"live",errorCategory:null};
      await this.saveCache({...cache,[direction]:live});
      return live;
    }catch(error){
      if(previous)return {...previous,freshness:"stale",errorCategory:error?.category||"provider_unavailable"};
      return {...unavailable(direction),errorCategory:error?.category||"provider_unavailable"};
    }
  }
}

export function selectCommuteDirection({date=new Date(),presence}={}){
  if(presence==="home")return "home_to_work";
  const hour=date.getHours();
  return hour>=14||hour<4?"work_to_home":"home_to_work";
}

export function safePlaces(places){
  return {
    home:{label:"Home",configured:Boolean(places?.home?.address),broadArea:places?.home?.broadArea||null,addressHidden:true},
    work:{label:"Work",configured:Boolean(places?.work?.address),broadArea:places?.work?.broadArea||null,addressHidden:true},
  };
}

export function unavailable(direction){
  return {routeStatus:"unavailable",normalDurationMinutes:null,currentDurationMinutes:null,delayMinutes:null,distanceKm:null,direction,trafficState:"unavailable",updatedAt:null,freshness:"unavailable",errorCategory:null};
}
