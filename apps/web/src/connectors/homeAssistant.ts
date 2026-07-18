import { BaseConnector, type ConnectorResult } from "./base";
import type { IntegrationStatus, Metric } from "../types/integration";

export class HomeAssistantConnector extends BaseConnector {
  id = "home-assistant";
  private readonly baseUrl: string;

  constructor(baseUrl = "/api/home-assistant") {
    super();
    this.baseUrl = baseUrl;
  }

  async getStatus(): Promise<ConnectorResult<IntegrationStatus>> {
    try {
      const response = await fetch(`${this.baseUrl}/status`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return { ok: true, data: "connected", updatedAt: new Date().toISOString() };
    } catch (error) {
      return { ok: false, data: "offline", error: error instanceof Error ? error.message : "Unknown error", updatedAt: new Date().toISOString() };
    }
  }

  async getMetrics(): Promise<ConnectorResult<Metric[]>> {
    try {
      const response = await fetch(`${this.baseUrl}/metrics`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as Metric[];
      return { ok: true, data, updatedAt: new Date().toISOString() };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "Unknown error", updatedAt: new Date().toISOString() };
    }
  }
}
