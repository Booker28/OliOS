import { ArrowUp, Mic, Sparkles } from "lucide-react";
import type { NovaOrbState } from "./novaState";

export function AIOrb({ compact = false,state="idle" }: { compact?: boolean;state?:NovaOrbState }) { return <div className={`orb-stage ${compact ? "compact" : ""}`} data-nova-state={state}><div className="halo halo-one"/><div className="halo halo-two"/><div className="ai-orb"><div className="orb-core"><Sparkles size={compact ? 24 : 34}/></div></div><div className="orb-caption"><strong>NOVA</strong><span>{state} · Local</span></div></div>; }

export function AIConsole({ expanded = false }: { expanded?: boolean }) {
  return <div className={`ai-console ${expanded ? "expanded" : ""}`}><div className="console-title"><Sparkles size={18}/> NOVA · Prepared</div><div className="chat-stream">{expanded && <div className="message ai">Das NOVA-Backend ist vorbereitet. OpenAI-Aufrufe und Sprache sind noch nicht aktiviert.</div>}</div><div className="console-input"><button aria-label="NOVA Sprache vorbereitet" disabled><Mic size={18}/></button><input disabled placeholder="NOVA Prepared – noch keine Live-Verbindung"/><button className="send" disabled><ArrowUp size={18}/></button></div></div>;
}
