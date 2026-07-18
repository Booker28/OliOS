import type { OliOSConnector } from "./base";
import { HomeAssistantConnector } from "./homeAssistant";

class ConnectorRegistry {
  private connectors = new Map<string, OliOSConnector>();

  register(connector: OliOSConnector) {
    this.connectors.set(connector.id, connector);
    return this;
  }

  get(id: string) {
    return this.connectors.get(id);
  }

  getAll() {
    return [...this.connectors.values()];
  }
}

export const connectorRegistry = new ConnectorRegistry()
  .register(new HomeAssistantConnector());

// Später:
// .register(new AudiConnector())
// .register(new LGThinQConnector())
// .register(new TeslaConnector())
