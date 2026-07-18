import {
  Car,
  CloudSun,
  HeartPulse,
  Home,
  Snowflake,
  Sun,
} from "lucide-react";
import type { Integration } from "../types/integration";

export const initialIntegrations: Integration[] = [
  {
    id: "home-assistant",
    name: "Home Assistant",
    description: "Zentrale Smart-Home-Steuerung",
    status: "connected",
    accent: "#4ad8ff",
    icon: Home,
    metrics: [
      { id: "devices", label: "Geräte online", value: "42" },
      { id: "temperature", label: "Innen", value: "21.4", unit: "°C" },
    ],
  },
  {
    id: "huawei",
    name: "Huawei Energy",
    description: "PV, Speicher und Wallbox",
    status: "connected",
    accent: "#61f3c7",
    icon: Sun,
    metrics: [
      { id: "pv", label: "PV-Leistung", value: "6.4", unit: "kW" },
      { id: "yield", label: "Tagesertrag", value: "32.3", unit: "kWh" },
    ],
  },
  {
    id: "audi",
    name: "Audi",
    description: "Fahrzeugstatus und Ladeplanung",
    status: "available",
    accent: "#ff8585",
    icon: Car,
    metrics: [],
  },
  {
    id: "lg-thinq",
    name: "LG ThinQ",
    description: "Klima- und Haushaltsgeräte",
    status: "available",
    accent: "#da8aff",
    icon: Snowflake,
    metrics: [],
  },
  {
    id: "health",
    name: "Health",
    description: "Apple Health und Watch",
    status: "available",
    accent: "#ff83ae",
    icon: HeartPulse,
    metrics: [],
  },
  {
    id: "weather",
    name: "Weather",
    description: "Lokales Wetter und Prognose",
    status: "connected",
    accent: "#ffd66f",
    icon: CloudSun,
    metrics: [{ id: "outside", label: "Außen", value: "18", unit: "°C" }],
  },
];
