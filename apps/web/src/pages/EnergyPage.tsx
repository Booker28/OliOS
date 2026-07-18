import { BatteryCharging, Home, PlugZap, Sun, Zap } from "lucide-react";
import { DataFreshness, GlassPanel, PageHeader } from "../components/shared";
import { useApp } from "../state/AppContext";

const value = (v: number | null, suffix = "", digits = 1) => v === null ? "—" : `${v.toFixed(digits)}${suffix}`;

export function EnergyPage() {
  const { dashboard, refresh, loading } = useApp();
  const energy = dashboard?.energy;
  const live = energy?.status === "live";
  const energyRecommendation = dashboard?.recommendations.find((item) => item.source === "energy");

  return <div className="page-stack">
    <PageHeader
      eyebrow="Live energy intelligence"
      title="Energy Center"
      description="Bestätigte Home-Assistant-Entitäten für PV, Speicher, Hausverbrauch und Netz."
      actions={<><button className="text-button" onClick={() => void refresh()}>{loading ? "Lädt…" : "Aktualisieren"}</button><DataFreshness status={energy?.status} updatedAt={energy?.updatedAt}/></>}
    />
    <div className="metric-grid">
      <Metric icon={Sun} label="PV aktuell" value={value(energy?.solarKw ?? null, " kW")} detail={energy?.dailyYieldKwh == null ? "Tagesertrag nicht zugeordnet" : `${energy.dailyYieldKwh.toFixed(1)} kWh heute`}/>
      <Metric icon={Home} label="Hausverbrauch" value={value(energy?.homeKw ?? null, " kW")} detail={energy?.entities?.homePower || "Nicht zugeordnet"}/>
      <Metric icon={BatteryCharging} label="Speicher" value={energy?.batteryPercent == null ? "—" : `${Math.round(energy.batteryPercent)}%`} detail={energy?.batteryKw == null ? "Leistung nicht zugeordnet" : `${energy.batteryKw.toFixed(3)} kW`}/>
      <Metric icon={PlugZap} label="Netz" value={value(energy?.gridKw == null ? null : Math.abs(energy.gridKw), " kW", 3)} detail={energy?.gridKw == null ? "Nicht zugeordnet" : energy.gridKw < 0 ? "Einspeisung" : energy.gridKw > 0 ? "Bezug" : "Ausgeglichen"}/>
    </div>
    <div className="content-grid two-one">
      <GlassPanel eyebrow="Confirmed entities" title="Home Assistant Mapping" className="chart-panel">
        <div className="entity-map">{Object.entries(energy?.entities || {}).map(([key,id]) => <div key={key}><span>{key}</span><strong>{id || "unmapped"}</strong></div>)}</div>
      </GlassPanel>
      <GlassPanel eyebrow={`${energy?.status || "offline"} flow`} title="Energy Routing" className="routing-panel">
        <div className="energy-node sun"><Sun/><span>Solar</span><strong>{value(energy?.solarKw ?? null," kW")}</strong></div>
        <div className={`flow-line ${live ? "active" : ""}`}/>
        <div className="energy-node"><Home/><span>Haus</span><strong>{value(energy?.homeKw ?? null," kW")}</strong></div>
        <div className={`flow-line ${live ? "active" : ""}`}/>
        <div className="energy-node"><BatteryCharging/><span>Speicher</span><strong>{energy?.batteryPercent == null ? "—" : `${Math.round(energy.batteryPercent)}%`}</strong></div>
        <div className="flow-line"/>
        <div className="energy-node"><PlugZap/><span>Wallbox</span><strong>{value(energy?.wallboxKw ?? null," kW")}</strong></div>
      </GlassPanel>
    </div>
    {energyRecommendation && <GlassPanel eyebrow="Optimization" title="OliOS Energy Insight" className="insight-card"><div className="insight-icon"><Zap/></div><div><strong>{energyRecommendation.title}</strong><p>{energyRecommendation.body}</p></div></GlassPanel>}
  </div>;
}

function Metric({icon:Icon,label,value:displayValue,detail}:{icon:typeof Sun;label:string;value:string;detail:string}) {
  return <GlassPanel className="metric-card"><Icon/><span>{label}</span><strong>{displayValue}</strong><small>{detail}</small></GlassPanel>;
}
