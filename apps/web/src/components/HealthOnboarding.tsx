import { Check, Clock3, ExternalLink, Network, QrCode, RefreshCw, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { oliosApi } from "../services/oliosApi";
import type { HealthOnboardingConfig, HealthSnapshot, HealthSyncState } from "../types/app";
import { GlassPanel, StatusBadge } from "./shared";

const syncLabel=(sync:HealthSyncState|null)=>sync?`Valid · ${new Date(sync.updatedAt).toLocaleString("de-DE")}`:"Waiting for first valid payload";

export function HealthOnboarding({health}:{health?:HealthSnapshot}) {
  const [config,setConfig]=useState<HealthOnboardingConfig|null>(null);
  const [lanIp,setLanIp]=useState("");
  const [error,setError]=useState<string|null>(null);
  const load=useCallback(async()=>{try{const next=await oliosApi.healthOnboarding();setConfig(next);setLanIp(next.network.address||"");setError(null)}catch(cause){setError(cause instanceof Error?cause.message:"Onboarding unavailable")}},[]);
  useEffect(()=>{void load();const timer=window.setInterval(()=>void load(),10_000);return()=>window.clearInterval(timer)},[health?.updatedAt,load]);
  const saveIp=async()=>{try{const next=await oliosApi.setHealthLanIp(lanIp.trim());setConfig(next);setError(null)}catch(cause){setError(cause instanceof Error?cause.message:"Invalid LAN IP")}};
  const metrics=config?.connection.metrics||null;
  const workouts=config?.connection.workouts||null;
  return <div className="health-onboarding">
    <GlassPanel eyebrow="Guided local setup" title="Connect Apple Health" action={<StatusBadge tone={metrics?undefined:config?.connection.status==="stale"?"warning":"neutral"}>{metrics?"Metrics connected":config?.connection.status==="stale"?"Stale":"Waiting"}</StatusBadge>} className="onboarding-summary">
      <div className="onboarding-config">
        <div><Network/><span>Mac mini LAN IP</span><strong>{config?.network.address||"Not detected"}</strong><small>{config?.network.source||"unavailable"}</small></div>
        <div><Smartphone/><span>Import endpoint</span><strong>{config?.endpoint||"Unavailable"}</strong><small>POST · port {config?.importPort||8788}</small></div>
        <div><ShieldCheck/><span>Bearer token</span><strong>{config?.token.masked||"Not configured"}</strong><small>{config?.token.configured?"Configured locally":"Run npm run health:token -w api"}</small></div>
        <div><Clock3/><span>Last successful sync</span><strong>{config?.connection.lastSuccessfulSync?new Date(config.connection.lastSuccessfulSync).toLocaleString("de-DE"):"—"}</strong><small>{config?.connection.freshness||"unavailable"}</small></div>
      </div>
      <div className="lan-override"><label htmlFor="health-lan-ip">LAN IP override</label><input id="health-lan-ip" value={lanIp} onChange={(event)=>setLanIp(event.target.value)} placeholder="192.168.x.x"/><button className="primary-button" onClick={()=>void saveIp()}><RefreshCw/> Apply</button></div>
      {error&&<div className="inline-status warning">{error}</div>}
      <div className="health-metrics-list">{config?.selectedMetrics.map((metric)=><span key={metric}>{metric}</span>)}</div>
    </GlassPanel>
    <div className="content-grid">
      <AutomationCard index="1" title="Health Metrics" type="metrics" ready={Boolean(config?.qrAvailable)} sync={metrics}/>
      <AutomationCard index="2" title="Workouts" type="workouts" ready={Boolean(config?.qrAvailable)} sync={workouts}/>
    </div>
    <GlassPanel eyebrow="Private onboarding" title="Setup checklist" className="setup-checklist">
      {["Install or open Health Auto Export","Scan Health Metrics and confirm the automation","Scan Workouts and confirm the automation","Allow the selected Apple Health permissions","Enable Background App Refresh","Disable Low Power Mode during the first sync","Run each automation once","Wait for both validation results in OliOS"].map((step,index)=><div key={step}><span>{index+1}</span><p>{step}</p>{index===7&&metrics&&workouts&&<Check/>}</div>)}
    </GlassPanel>
  </div>;
}

function AutomationCard({index,title,type,ready,sync}:{index:string;title:string;type:"metrics"|"workouts";ready:boolean;sync:HealthSyncState|null}) {
  return <GlassPanel eyebrow={`Automation ${index}`} title={title} action={<StatusBadge tone={sync?undefined:"neutral"}>{sync?"Connected":"Waiting"}</StatusBadge>} className="qr-card">
    {ready?<><div className="qr-frame"><img src={oliosApi.healthQrUrl(type)} alt={`${title} Health Auto Export setup QR code`}/></div><a className="primary-button" href={oliosApi.healthOpenUrl(type)}><ExternalLink/> Open on iPhone</a></>:<div className="empty-state"><QrCode/><strong>QR unavailable</strong><p>Configure a token and private LAN IP first.</p></div>}
    <p className="qr-warning"><ShieldAlert/> Sensitive: this QR contains the local bearer token. Do not share or screenshot it.</p>
    <p className="sync-result">{syncLabel(sync)}</p>
  </GlassPanel>;
}
