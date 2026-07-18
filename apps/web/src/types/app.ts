import type { LucideIcon } from "lucide-react";
export type PageId = "overview"|"energy"|"security"|"home"|"mobility"|"health"|"life"|"ai"|"integrations"|"settings";
export type DataStatus = "live"|"imported"|"stale"|"offline"|"not_connected";
export interface NavItem { id:PageId; label:string; icon:LucideIcon }
export interface EnergySnapshot { status:DataStatus; source:string; updatedAt:string|null; solarKw:number|null; homeKw:number|null; gridKw:number|null; batteryPercent:number|null; batteryKw:number|null; wallboxKw:number|null; dailyYieldKwh:number|null; selfSufficiencyPercent:number|null; entities:Record<string,string|null>; error?:string }
export interface HomeSnapshot { status:DataStatus; source:string; updatedAt:string|null; peopleHome:number|null; homeZone:string; activeLights:{id:string;name:string}[]; openContacts:{id:string;name:string}[]; mappedContacts:{id:string;name:string;state:string}[]; unavailableEntities:number|null; totalEntities:number|null; error?:string }
export interface WeatherSnapshot { status:DataStatus; source:string; updatedAt:string|null; temperature:number|null; weatherCode:number|null; precipitationProbability:number|null; windSpeed:number|null; max:number|null; min:number|null }
export interface HealthWorkout { type:string;start:string|null;end:string|null;durationMinutes:number|null;activeEnergyKcal:number|null }
export interface HealthSnapshot { status:DataStatus; source:string; updatedAt:string|null; sampleAt:string|null; steps:number|null; restingHeartRate:number|null; sleepHours:number|null; activeEnergyKcal:number|null; weightKg:number|null; workouts:HealthWorkout[] }
export interface CalendarEvent { id:string; title:string; start:string|null; end:string|null; location:string|null }
export interface Recommendation { source:"energy"|"home"|"weather"|"health"; level:"info"|"success"|"warning"; title:string; body:string }
export interface DashboardSnapshot { energy:EnergySnapshot; home:HomeSnapshot; weather:WeatherSnapshot; health:HealthSnapshot; calendar:CalendarEvent[]; recommendations:Recommendation[]; briefing:{greeting:string;summary:string;recommendations:Recommendation[]} }
export interface Device { id:string;name:string;room:string;type:"light"|"climate"|"sensor"|"media"|"lock";online:boolean;active:boolean;value?:string }
export interface CameraDevice { id:string;name:string;provider:"Ring"|"Blink"|"Home Assistant";location:string;online:boolean;armed:boolean;lastMotion:string }
export interface NotificationItem { id:string;title:string;body:string;time:string;unread:boolean;level:"info"|"success"|"warning" }
