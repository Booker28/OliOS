import { BatteryCharging, Car, CloudSun, Cpu, HeartPulse, Home, Lightbulb, ShieldCheck, Sun, Thermometer, Wifi, WifiOff, Zap } from "lucide-react";
import { AIConsole, AIOrb } from "../components/AIExperience";
import { DataFreshness, GlassPanel } from "../components/shared";
import { oliosApi } from "../services/oliosApi";
import { useApp } from "../state/AppContext";

const fmt = (value: number | null, digits = 1) => value === null ? "—" : value.toFixed(digits);
const weatherText = (code: number | null) => code === null ? "Keine Wetterdaten" : code < 3 ? "Klar" : code < 50 ? "Bewölkt" : code < 70 ? "Regen" : code < 80 ? "Schauer" : "Gewitter";

export function OverviewPage() {
  const { dashboard, refresh, setPage, apiError } = useApp();
  const energy = dashboard?.energy;
  const home = dashboard?.home;
  const weather = dashboard?.weather;
  const commute=dashboard?.commute;
  const route=commute?.routes[commute.defaultDirection];
  const recommendations = dashboard?.recommendations || [];
  const date = new Intl.DateTimeFormat("de-DE",{weekday:"long",day:"2-digit",month:"long",year:"numeric"}).format(new Date());
  const turnOffLights = async () => {
    if (!home?.activeLights.length) return;
    await oliosApi.callHomeService("light","turn_off",{entity_id:home.activeLights.map((light) => light.id)});
    await refresh();
  };

  return <div className="dashboard-grid">
    <div className="main-column">
      <GlassPanel eyebrow={date} title={dashboard?.briefing.greeting || "OliOS verbindet sich …"} className="briefing">
        <p>{apiError ? "Das lokale OliOS-Backend ist nicht erreichbar." : dashboard?.briefing.summary || "Keine aktuellen Live-Fakten verfügbar."}</p>
        {recommendations.length > 0 && <div className="timeline">{recommendations.slice(0,3).map((item,index) => <div key={item.title}><span>{String(index+1).padStart(2,"0")}</span><Zap size={16}/><strong>{item.title}</strong></div>)}</div>}
      </GlassPanel>
      <section className="hero"><AIOrb/><AIConsole/></section>
      {recommendations.length > 0 && <GlassPanel eyebrow="Live intelligence" title="Was jetzt relevant ist"><div className="recommendation-list">{recommendations.map((item) => <article key={item.title} className={item.level}><Zap size={16}/><div><strong>{item.title}</strong><p>{item.body}</p></div></article>)}</div></GlassPanel>}
    </div>
    <aside className="right-column">
      <GlassPanel eyebrow="Home Assistant" title="Energy Flow" action={<DataFreshness status={energy?.status} updatedAt={energy?.updatedAt}/>} className="energy">
        <div className="energy-value"><strong>{fmt(energy?.solarKw ?? null)}</strong> kW</div>
        <span className="energy-label">PV-Produktion aktuell</span>
        <div className="energy-flow">
          <div><Sun size={20}/><span>PV</span><strong>{fmt(energy?.solarKw ?? null)} kW</strong></div><i/>
          <div><Home size={20}/><span>Haus</span><strong>{fmt(energy?.homeKw ?? null)} kW</strong></div><i/>
          <div><BatteryCharging size={20}/><span>Speicher</span><strong>{energy?.batteryPercent == null ? "—" : `${Math.round(energy.batteryPercent)}%`}</strong></div>
        </div>
      </GlassPanel>
      <GlassPanel eyebrow={weather?.status === "live" ? "Moosinning · live" : "Moosinning · offline"} title="Weather" className="weather">
        <div><CloudSun size={42}/><strong>{weather?.temperature == null ? "—" : `${Math.round(weather.temperature)}°`}</strong></div>
        <span>{weatherText(weather?.weatherCode ?? null)} · {weather?.max == null ? "—" : `${Math.round(weather.max)}°`} / {weather?.min == null ? "—" : `${Math.round(weather.min)}°`} · Regen {weather?.precipitationProbability ?? "—"}%</span>
      </GlassPanel>
      <GlassPanel eyebrow={`${route?.freshness||"unavailable"} · ${route?.updatedAt?new Date(route.updatedAt).toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}):"—"}`} title="Commute" className="commute-card">
        <div><Car/><span>{commute?.defaultDirection==="work_to_home"?"Nach Hause":"Zur Arbeit"}</span><strong>{route?.currentDurationMinutes==null?"—":`${route.currentDurationMinutes} min`}</strong></div>
        <p>{route?.trafficState==="unavailable"?"Keine Routendaten":`${route?.trafficState} · ${route?.delayMinutes||0} min Verzögerung${route?.distanceKm==null?"":` · ${route.distanceKm} km`}`}</p>
      </GlassPanel>
      <GlassPanel eyebrow="Control" title="Quick Actions" className="quick">
        <div className="quick-grid">
          <button className={home?.activeLights.length ? "is-active" : ""} disabled={home?.status !== "live" || !home.activeLights.length} onClick={() => void turnOffLights()}><Lightbulb size={19}/><span>{home?.activeLights.length ? `${home.activeLights.length} Licht aus` : "Kein Licht an"}</span></button>
          <button onClick={() => setPage("home")}><Thermometer size={19}/><span>Home</span></button>
          <button onClick={() => setPage("mobility")}><BatteryCharging size={19}/><span>Laden</span></button>
          <button onClick={() => setPage("health")}><HeartPulse size={19}/><span>Health</span></button>
        </div>
      </GlassPanel>
      <GlassPanel eyebrow="OliOS Core" title="System" className="system">
        <div><Cpu size={17}/><span>OliOS API</span><strong>{apiError ? "Offline" : "Online"}</strong></div>
        <div>{home?.status === "live" ? <Wifi size={17}/> : <WifiOff size={17}/>}<span>Home Assistant</span><strong>{home?.status === "live" ? "Live" : home?.status === "stale" ? "Stale" : "Offline"}</strong></div>
        <div><ShieldCheck size={17}/><span>Apple Health</span><strong>{dashboard?.health.status === "imported" ? "Imported" : dashboard?.health.status === "stale" ? "Stale" : "Unavailable"}</strong></div>
      </GlassPanel>
    </aside>
  </div>;
}
