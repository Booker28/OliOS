import { ArrowUp, Mic, Sparkles } from "lucide-react";
import { useState } from "react";
import { oliosApi } from "../services/oliosApi";

export function AIOrb({ compact = false }: { compact?: boolean }) { return <div className={`orb-stage ${compact ? "compact" : ""}`}><div className="halo halo-one"/><div className="halo halo-two"/><div className="ai-orb"><div className="orb-core"><Sparkles size={compact ? 24 : 34}/></div></div><div className="orb-caption"><strong>Oli AI</strong><span>Listening · Ready</span></div></div>; }

export function AIConsole({ expanded = false }: { expanded?: boolean }) {
  const [value, setValue] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "ai"; text: string }[]>(expanded ? [{ role: "ai", text: "Hi Oli. Dein Zuhause läuft ruhig. Was möchtest du wissen oder steuern?" }] : []);
  const [busy, setBusy] = useState(false);
  const send = async () => { const clean = value.trim(); if (!clean || busy) return; setValue(""); setMessages((m) => [...m, { role: "user", text: clean }]); setBusy(true); const result = await oliosApi.sendCommand(clean); setMessages((m) => [...m, { role: "ai", text: result.answer }]); setBusy(false); };
  return <div className={`ai-console ${expanded ? "expanded" : ""}`}><div className="console-title"><Sparkles size={18}/> Was möchtest du wissen oder steuern?</div><div className="chat-stream">{messages.map((message, i) => <div key={i} className={`message ${message.role}`}>{message.text}</div>)}{busy && <div className="typing"><i/><i/><i/></div>}</div><div className="console-input"><button aria-label="Sprache"><Mic size={18}/></button><input value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void send()} placeholder="Frag OliOS – oder steuere dein Zuhause …"/><button className="send" onClick={() => void send()}><ArrowUp size={18}/></button></div></div>;
}
