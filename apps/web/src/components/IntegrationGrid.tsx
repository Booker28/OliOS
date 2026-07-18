import { Check, Plus } from "lucide-react";
import { useIntegrations } from "../state/IntegrationContext";
import { GlassPanel } from "./GlassPanel";
import type { CSSProperties } from "react";

export function IntegrationGrid() {
  const { integrations, selectedId, select, toggle } = useIntegrations();

  return (
    <GlassPanel
      eyebrow="Ecosystem"
      title="Connected Environments"
      className="integrations-panel"
      action={<button className="text-button">Manage</button>}
    >
      <div className="integration-grid">
        {integrations.map((integration) => {
          const Icon = integration.icon;
          const connected = integration.status === "connected";

          return (
            <article
              key={integration.id}
              className={`integration-card ${selectedId === integration.id ? "selected" : ""}`}
              style={{ "--accent": integration.accent } as CSSProperties}
              onClick={() => select(integration.id)}
            >
              <div className="integration-head">
                <div className="integration-icon"><Icon size={20} /></div>
                <button
                  className={`integration-toggle ${connected ? "on" : ""}`}
                  onClick={(event) => {
                    event.stopPropagation();
                    toggle(integration.id);
                  }}
                >
                  {connected ? <Check size={13} /> : <Plus size={13} />}
                </button>
              </div>
              <strong>{integration.name}</strong>
              <span>{integration.description}</span>
              <div className={`integration-status ${integration.status}`}>
                <i /> {integration.status}
              </div>
            </article>
          );
        })}
      </div>
    </GlassPanel>
  );
}
