import { ArrowUp, Mic, Sparkles } from "lucide-react";

export function AIOrb({ compact = false }: { compact?: boolean }) { return <div className={`orb-stage ${compact ? "compact" : ""}`}><div className="halo halo-one"/><div className="halo halo-two"/><div className="ai-orb"><div className="orb-core"><Sparkles size={compact ? 24 : 34}/></div></div><div className="orb-caption"><strong>Oli AI</strong><span>Prepared · Local</span></div></div>; }

export function AIConsole({ expanded = false }: { expanded?: boolean }) {
  return <div className={`ai-console ${expanded ? "expanded" : ""}`}><div className="console-title"><Sparkles size={18}/> Oli AI · Prepared</div><div className="chat-stream">{expanded && <div className="message ai">Der lokale AI-Core ist vorbereitet, aber noch nicht mit einem Backend-Endpunkt verbunden.</div>}</div><div className="console-input"><button aria-label="Sprache vorbereitet" disabled><Mic size={18}/></button><input disabled placeholder="AI-Core Prepared – noch keine Live-Verbindung"/><button className="send" disabled><ArrowUp size={18}/></button></div></div>;
}
