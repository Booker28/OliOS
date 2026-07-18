import {
  Bot,
  CalendarDays,
  Car,
  Gauge,
  HeartPulse,
  Home,
  LayoutDashboard,
  Settings,
  Sparkles,
  Zap,
} from "lucide-react";
import { useState } from "react";

const items = [
  ["Overview", LayoutDashboard],
  ["Energy", Zap],
  ["Home", Home],
  ["Mobility", Car],
  ["Health", HeartPulse],
  ["Calendar", CalendarDays],
  ["Integrations", Gauge],
] as const;

export function Sidebar() {
  const [active, setActive] = useState("Overview");

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><Sparkles size={19} /></div>
        <div><strong>OliOS</strong><span>Personal Intelligence</span></div>
      </div>

      <nav>
        {items.map(([label, Icon]) => (
          <button
            key={label}
            className={active === label ? "nav-item active" : "nav-item"}
            onClick={() => setActive(label)}
          >
            <Icon size={18} /><span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="ai-status">
          <div className="small-orb"><Bot size={18} /></div>
          <div><strong>Oli AI</strong><span><i /> Online</span></div>
        </div>
        <button className="nav-item"><Settings size={18} /><span>Settings</span></button>
      </div>
    </aside>
  );
}
