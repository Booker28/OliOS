import { Camera, Radio, ShieldCheck } from "lucide-react";
import { GlassPanel, PageHeader, StatusBadge } from "../components/shared";

const preparedConnectors = [
  { name: "Ring", location: "Kameras und Türklingeln" },
  { name: "Blink", location: "Kamerasystem" },
  { name: "Home Assistant", location: "Kamera- und Alarm-Entities" },
];

export function SecurityPage() {
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Ring · Blink · Home Assistant"
        title="Security Center"
        description="Die Oberfläche ist vorbereitet. Sicherheitsdaten werden erst als live angezeigt, wenn ein Kamera- oder Alarm-Connector vorhanden ist."
        actions={<StatusBadge tone="neutral">Prepared</StatusBadge>}
      />
      <div className="security-summary">
        <GlassPanel className="security-hero">
          <div className="shield-visual"><ShieldCheck /></div>
          <div>
            <span className="eyebrow">Connector state</span>
            <h2>Security ist vorbereitet.</h2>
            <p>Aktuell existiert kein Security-Endpunkt im OliOS Backend. Deshalb werden keine Schutz- oder Alarmzustände simuliert.</p>
          </div>
          <button className="primary-button" disabled><ShieldCheck /> Prepared</button>
        </GlassPanel>
        <GlassPanel eyebrow="Live data" title="Activity" className="activity-stats">
          <div><strong>—</strong><span>Bewegungen</span></div>
          <div><strong>—</strong><span>Alarme</span></div>
          <div><strong>—</strong><span>Kameras</span></div>
        </GlassPanel>
      </div>
      <div className="camera-grid">
        {preparedConnectors.map((connector) => (
          <GlassPanel key={connector.name} className="camera-card">
            <div className="camera-preview">
              <div className="camera-grid-lines" />
              <Camera />
              <span>Live preview prepared</span>
              <i className="live-dot">PREPARED</i>
            </div>
            <div className="camera-info">
              <div>
                <span>Connector</span>
                <h3>{connector.name}</h3>
                <p>{connector.location}</p>
              </div>
              <button disabled>Prepared</button>
            </div>
          </GlassPanel>
        ))}
      </div>
      <GlassPanel eyebrow="Event intelligence" title="Recent Activity" className="event-list">
        <article>
          <div className="event-icon"><Radio /></div>
          <div>
            <strong>Security event feed prepared</strong>
            <p>Ereignisse erscheinen hier, sobald das Backend einen Security-Feed bereitstellt.</p>
          </div>
          <time>—</time>
        </article>
      </GlassPanel>
    </div>
  );
}
