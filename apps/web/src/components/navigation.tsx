import { Bot, CalendarDays, Car, Gauge, HeartPulse, Home, LayoutDashboard, Menu, Settings, ShieldCheck, Sparkles, X, Zap } from "lucide-react";
import { useApp } from "../state/AppContext";
import type { NavItem } from "../types/app";

export const navItems: NavItem[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "energy", label: "Energy", icon: Zap },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "home", label: "Home", icon: Home },
  { id: "mobility", label: "Mobility", icon: Car },
  { id: "health", label: "Health", icon: HeartPulse },
  { id: "life", label: "Life", icon: CalendarDays },
  { id: "ai", label: "Oli AI", icon: Bot },
  { id: "integrations", label: "Integrations", icon: Gauge },
];

export function Sidebar() {
  const { page, setPage, mobileNavOpen, setMobileNavOpen } = useApp();
  return <>
    <button className="mobile-menu" onClick={() => setMobileNavOpen(!mobileNavOpen)} aria-label="Navigation öffnen">{mobileNavOpen ? <X /> : <Menu />}</button>
    <aside className={`sidebar ${mobileNavOpen ? "mobile-open" : ""}`}>
      <button className="brand" onClick={() => setPage("overview")}><div className="brand-mark"><Sparkles size={19} /></div><div><strong>OliOS</strong><span>Personal Intelligence</span></div></button>
      <nav>{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? "nav-item active" : "nav-item"} onClick={() => setPage(id)}><Icon size={18} /><span>{label}</span></button>)}</nav>
      <div className="sidebar-bottom"><button className="ai-status" onClick={() => setPage("ai")}><div className="small-orb"><Bot size={18} /></div><div><strong>Oli AI</strong><span><i /> Prepared · Local</span></div></button><button className={page === "settings" ? "nav-item active" : "nav-item"} onClick={() => setPage("settings")}><Settings size={18} /><span>Settings</span></button></div>
    </aside>
  </>;
}

export function MobileDock() {
  const { page, setPage } = useApp();
  const items = navItems.slice(0, 5);
  return <nav className="mobile-dock">{items.map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? "active" : ""} onClick={() => setPage(id)}><Icon /><span>{label}</span></button>)}</nav>;
}
