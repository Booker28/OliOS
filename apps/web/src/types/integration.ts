import type { LucideIcon } from "lucide-react";

export type IntegrationStatus = "connected" | "available" | "offline";

export interface Metric {
  id: string;
  label: string;
  value: string;
  unit?: string;
}

export interface Integration {
  id: string;
  name: string;
  description: string;
  status: IntegrationStatus;
  accent: string;
  icon: LucideIcon;
  metrics: Metric[];
}
