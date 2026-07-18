import { ArrowUp, Mic, Sparkles } from "lucide-react";
import { useState } from "react";

export function AIConsole() {
  const [value, setValue] = useState("");
  const [lastMessage, setLastMessage] = useState("");

  const send = () => {
    const clean = value.trim();
    if (!clean) return;
    setLastMessage(clean);
    setValue("");
  };

  return (
    <div className="ai-console">
      <div className="console-title"><Sparkles size={18} /> Was möchtest du wissen oder steuern?</div>
      {lastMessage && <div className="message">{lastMessage}</div>}
      <div className="console-input">
        <button aria-label="Sprache"><Mic size={18} /></button>
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && send()}
          placeholder="Frag OliOS – oder steuere dein Zuhause …"
        />
        <button className="send" onClick={send}><ArrowUp size={18} /></button>
      </div>
    </div>
  );
}
