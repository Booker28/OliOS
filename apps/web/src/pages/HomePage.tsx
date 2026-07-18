import { DoorOpen, Fan, Lightbulb, LockKeyhole, Radio } from "lucide-react";
import { useState } from "react";
import { DataFreshness, GlassPanel, PageHeader } from "../components/shared";
import { oliosApi } from "../services/oliosApi";
import { useApp } from "../state/AppContext";

export function HomePage() {
  const { dashboard, refresh } = useApp();
  const home = dashboard?.home;
  const live = home?.status === "live";
  const [command, setCommand] = useState<"idle" | "busy" | "success" | "error">("idle");

  const turnOffLights = async () => {
    if (!live || !home.activeLights.length || command === "busy") return;
    setCommand("busy");
    try {
      await oliosApi.callHomeService("light", "turn_off", {
        entity_id: home.activeLights.map((light) => light.id),
      });
      await refresh();
      setCommand("success");
    } catch {
      setCommand("error");
    }
  };

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Home Assistant"
        title="Smart Home"
        description="Live-Zustand aus Home Assistant. Steuerung wird nur angeboten, wenn passende Entitäten erkannt wurden."
        actions={<DataFreshness status={home?.status} updatedAt={home?.updatedAt}/>}
      />
      <div className="scene-row">
        <button onClick={() => void turnOffLights()} disabled={!live || !home.activeLights.length || command === "busy"}>
          <span><Lightbulb /></span>
          <strong>{command === "busy" ? "Wird ausgeschaltet …" : "Alles aus"}</strong>
          <small>{home?.activeLights.length ? `${home.activeLights.length} aktive Lichter` : "Keine Lichter aktiv"}</small>
        </button>
        <button disabled>
          <span><Fan /></span>
          <strong>Komfort</strong>
          <small>Prepared</small>
        </button>
        <button disabled>
          <span><LockKeyhole /></span>
          <strong>Nacht</strong>
          <small>Prepared</small>
        </button>
      </div>
      {command === "error" && <div className="inline-status warning">Home Assistant konnte den Lichtbefehl nicht ausführen.</div>}
      {command === "success" && <div className="inline-status success">Der Lichtbefehl wurde an Home Assistant gesendet.</div>}
      <GlassPanel eyebrow="Live state" title="Aktive Lichter" className="room-panel">
        <div className="device-grid">
          {home?.activeLights.length ? home.activeLights.map((light) => (
            <button
              key={light.id}
              className="device-card active"
              onClick={() => void oliosApi.callHomeService("light", "turn_off", { entity_id: light.id }).then(refresh)}
            >
              <div><Lightbulb /><i /></div>
              <strong>{light.name}</strong>
              <span>Zum Ausschalten tippen</span>
            </button>
          )) : <PreparedState icon={Lightbulb} title={live ? "Keine Lichter aktiv" : "Home Assistant nicht verbunden"} />}
        </div>
      </GlassPanel>
      <GlassPanel eyebrow="Live state" title="Offene Kontakte" className="room-panel">
        <div className="device-grid">
          {home?.openContacts.length ? home.openContacts.map((contact) => (
            <div key={contact.id} className="device-card active">
              <div><DoorOpen /><i /></div>
              <strong>{contact.name}</strong>
              <span>Offen</span>
            </div>
          )) : <PreparedState icon={Radio} title={!live ? "Kontaktdaten nicht verfügbar" : home?.mappedContacts.length ? "Alle Kontakte geschlossen" : "Keine Kontakt-Entitäten zugeordnet"} />}
        </div>
      </GlassPanel>
      <GlassPanel eyebrow="Confirmed mapping" title="Presence & Contacts" className="room-panel">
        <div className="entity-map">
          <div><span>homeZone</span><strong>{home?.homeZone || "unmapped"}</strong></div>
          <div><span>peopleHome</span><strong>{home?.peopleHome ?? "—"}</strong></div>
          <div><span>mappedContacts</span><strong>{home?.mappedContacts.length ?? "—"}</strong></div>
          <div><span>totalEntities</span><strong>{home?.totalEntities ?? "—"}</strong></div>
        </div>
      </GlassPanel>
    </div>
  );
}

function PreparedState({ icon: Icon, title }: { icon: typeof Lightbulb; title: string }) {
  return <div className="device-card"><div><Icon /></div><strong>{title}</strong><span>Live-Status</span></div>;
}
