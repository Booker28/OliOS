import type { CommuteSnapshot, DashboardSnapshot, HealthOnboardingConfig, HealthSnapshot, NovaStatus, SafePlace, VehicleSnapshot } from "../types/app";
const API_BASE = (import.meta.env.VITE_OLIOS_API_URL || "").replace(/\/$/, "");
async function request<T>(path:string, init?:RequestInit):Promise<T>{const response=await fetch(`${API_BASE}${path}`,{...init,headers:{"Content-Type":"application/json",...init?.headers}});if(!response.ok)throw new Error(`OliOS API ${response.status}`);return response.json() as Promise<T>}
export const oliosApi={
  dashboard:()=>request<DashboardSnapshot>("/api/dashboard"),
  status:()=>request<{status:string;version:string;homeAssistant:{configured:boolean;connected:boolean;error?:string};appleHealth:string;time:string}>("/api/status"),
  health:()=>request<HealthSnapshot>("/api/health"),
  mobility:()=>request<VehicleSnapshot>("/api/mobility"),
  novaStatus:()=>request<NovaStatus>("/api/nova/status"),
  commute:()=>request<CommuteSnapshot>("/api/commute"),
  places:()=>request<{home:SafePlace;work:SafePlace}>("/api/places"),
  savePlaces:(data:{homeAddress?:string;workAddress?:string;homeArea?:string;workArea?:string})=>request<{home:SafePlace;work:SafePlace}>("/api/places",{method:"POST",body:JSON.stringify(data)}),
  healthOnboarding:()=>request<HealthOnboardingConfig>("/api/health/onboarding"),
  setHealthLanIp:(lanIp:string)=>request<HealthOnboardingConfig>("/api/health/onboarding/network",{method:"POST",body:JSON.stringify({lanIp})}),
  healthQrUrl:(type:"metrics"|"workouts")=>`${API_BASE}/api/health/onboarding/qr?type=${type}`,
  healthOpenUrl:(type:"metrics"|"workouts")=>`${API_BASE}/api/health/onboarding/open?type=${type}`,
  callHomeService:(domain:string,service:string,data:Record<string,unknown>)=>request("/api/home/service",{method:"POST",body:JSON.stringify({domain,service,data})})
};
