import { Sparkles } from "lucide-react";

export function AIOrb() {
  return (
    <div className="orb-stage">
      <div className="halo halo-one" />
      <div className="halo halo-two" />
      <div className="ai-orb">
        <div className="orb-core"><Sparkles size={34} /></div>
      </div>
      <div className="orb-caption"><strong>Oli AI</strong><span>Listening · Ready</span></div>
    </div>
  );
}
