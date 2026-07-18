import { Bell, CheckCheck, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { navItems } from "./navigation";
import { useApp } from "../state/AppContext";

export function CommandPalette() {
  const { commandOpen, setCommandOpen, setPage } = useApp();
  const [query, setQuery] = useState("");
  const results = useMemo(() => navItems.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())), [query]);
  if (!commandOpen) return null;
  return <div className="overlay" onMouseDown={() => setCommandOpen(false)}><div className="command-palette" onMouseDown={(e) => e.stopPropagation()}><div className="command-search"><Search /><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Öffnen, suchen oder OliOS steuern …"/><button onClick={() => setCommandOpen(false)}><X /></button></div><div className="command-results"><span>Navigation</span>{results.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setPage(id); setCommandOpen(false); setQuery(""); }}><Icon /><strong>{label}</strong><kbd>↵</kbd></button>)}<span>Schnellbefehle</span>{["Alle Lichter ausschalten", "Security aktivieren", "Energieübersicht öffnen"].map((text) => <button key={text}><span className="command-dot" /><strong>{text}</strong></button>)}</div></div></div>;
}

export function NotificationDrawer() {
  const { notificationsOpen, setNotificationsOpen, notifications, markAllRead } = useApp();
  return <><div className={`drawer-backdrop ${notificationsOpen ? "visible" : ""}`} onClick={() => setNotificationsOpen(false)} /><aside className={`notification-drawer ${notificationsOpen ? "open" : ""}`}><header><div><span>OliOS</span><h2>Notifications</h2></div><button onClick={() => setNotificationsOpen(false)}><X /></button></header><button className="mark-read" onClick={markAllRead}><CheckCheck /> Alle als gelesen markieren</button><div className="notification-list">{notifications.map((item) => <article key={item.id} className={item.unread ? "unread" : ""}><div className={`notice-icon ${item.level}`}><Bell /></div><div><strong>{item.title}</strong><p>{item.body}</p><time>{item.time}</time></div></article>)}</div></aside></>;
}
