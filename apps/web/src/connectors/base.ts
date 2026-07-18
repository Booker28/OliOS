import type { IntegrationStatus, Metric } from "../types/integration";

export interface ConnectorResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  updatedAt: string;
}

export interface OliOSConnector {
  id: string;
  connect(): Promise<ConnectorResult<boolean>>;
  disconnect(): Promise<void>;
  getStatus(): Promise<ConnectorResult<IntegrationStatus>>;
  getMetrics(): Promise<ConnectorResult<Metric[]>>;
}

export abstract class BaseConnector implements OliOSConnector {
  abstract id: string;

  async connect(): Promise<ConnectorResult<boolean>> {
    return { ok: true, data: true, updatedAt: new Date().toISOString() };
  }

  async disconnect(): Promise<void> {
    return Promise.resolve();
  }

  abstract getStatus(): Promise<ConnectorResult<IntegrationStatus>>;
  abstract getMetrics(): Promise<ConnectorResult<Metric[]>>;
}
