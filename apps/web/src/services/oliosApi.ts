import type { DashboardSnapshot, HealthSnapshot } from "../types/app";
const API_BASE = (import.meta.env.VITE_OLIOS_API_URL || "").replace(/\/$/, "");
async function request<T>(path:string, init?:RequestInit):Promise<T>{const response=await fetch(`${API_BASE}${path}`,{...init,headers:{"Content-Type":"application/json",...init?.headers}});if(!response.ok)throw new Error(`OliOS API ${response.status}`);return response.json() as Promise<T>}
export const oliosApi={
  dashboard:()=>request<DashboardSnapshot>("/api/dashboard"),
  status:()=>request<{status:string;version:string;homeAssistant:{configured:boolean;connected:boolean;error?:string};appleHealth:string;time:string}>("/api/status"),
  health:()=>request<HealthSnapshot>("/api/health"),
  callHomeService:(domain:string,service:string,data:Record<string,unknown>)=>request("/api/home/service",{method:"POST",body:JSON.stringify({domain,service,data})}),
  async sendCommand(command:string){return {answer:`„${command}“ ist angekommen. Der nächste Schritt koppelt diesen Dialog mit dem lokalen AI-Core.`}}
};
