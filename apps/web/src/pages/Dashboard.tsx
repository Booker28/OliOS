import {
  BatteryCharging,
  Bell,
  CalendarClock,
  CloudSun,
  Cpu,
  Home,
  Lightbulb,
  Search,
  ShieldCheck,
  Sun,
  Thermometer,
  Wifi,
  Zap,
} from "lucide-react";
import { AIConsole } from "../components/AIConsole";
import { AIOrb } from "../components/AIOrb";
import { GlassPanel } from "../components/GlassPanel";
import { IntegrationGrid } from "../components/IntegrationGrid";
import { Sidebar } from "../components/Sidebar";

export function Dashboard() {
  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <Sidebar />

      <main className="workspace">
        <header className="topbar">
          <div className="system-pill"><Wifi size={14} /> All systems operational</div>
          <div className="top-actions">
            <button><Search size={18} /></button>
            <button className="notify"><Bell size={18} /><i /></button>
            <div className="avatar">OW</div>
          </div>
        </header>

        <div className="dashboard-grid">
          <div className="main-column">
            <GlassPanel
              eyebrow="Saturday · 18 July"
              title="Guten Morgen, Oli."
              className="briefing"
            >
              <p>
                Dein Haus läuft ruhig. Die PV produziert deutlich mehr als dein aktueller
                Verbrauch. Heute stehen drei relevante Punkte an.
              </p>
              <div className="timeline">
                <div><span>09:30</span><CalendarClock size={16} /><strong>Global Digital Weekly</strong></div>
                <div><span>12:15</span><Zap size={16} /><strong>PV-Überschuss erwartet</strong></div>
                <div><span>17:30</span><Home size={16} /><strong>Kinder abholen</strong></div>
              </div>
            </GlassPanel>

            <section className="hero">
              <AIOrb />
              <AIConsole />
            </section>

            <IntegrationGrid />
          </div>

          <aside className="right-column">
            <GlassPanel eyebrow="Live" title="Energy Flow" className="energy">
              <div className="energy-value"><strong>6.4</strong> kW</div>
              <span className="energy-label">PV-Produktion aktuell</span>
              <div className="energy-flow">
                <div><Sun size={20} /><span>PV</span><strong>6.4 kW</strong></div>
                <i />
                <div><Home size={20} /><span>Haus</span><strong>1.8 kW</strong></div>
                <i />
                <div><BatteryCharging size={20} /><span>Speicher</span><strong>78%</strong></div>
              </div>
            </GlassPanel>

            <GlassPanel eyebrow="Moosinning" title="Weather" className="weather">
              <div><CloudSun size={42} /><strong>18°</strong></div>
              <span>Sonnig · 24° / 13°</span>
            </GlassPanel>

            <GlassPanel eyebrow="Control" title="Quick Actions" className="quick">
              <div className="quick-grid">
                <button><Lightbulb size={19} /><span>Licht</span></button>
                <button><Thermometer size={19} /><span>Klima</span></button>
                <button><BatteryCharging size={19} /><span>Laden</span></button>
                <button><Zap size={19} /><span>Energie</span></button>
              </div>
            </GlassPanel>

            <GlassPanel eyebrow="OliOS Core" title="System" className="system">
              <div><Cpu size={17} /><span>MCP Server</span><strong>Online</strong></div>
              <div><Wifi size={17} /><span>Home Assistant</span><strong>Connected</strong></div>
              <div><ShieldCheck size={17} /><span>Local Privacy</span><strong>Protected</strong></div>
            </GlassPanel>
          </aside>
        </div>
      </main>
    </div>
  );
}
