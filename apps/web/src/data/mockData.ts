import type { CameraDevice, Device, NotificationItem } from "../types/app";

export const initialDevices: Device[] = [
  { id: "living-light", name: "Wohnzimmer Licht", room: "Wohnzimmer", type: "light", online: true, active: false },
  { id: "kitchen-light", name: "Küche Licht", room: "Küche", type: "light", online: true, active: true },
  { id: "living-climate", name: "Klima Wohnzimmer", room: "Wohnzimmer", type: "climate", online: true, active: false, value: "22°" },
  { id: "bedroom-climate", name: "Klima Schlafzimmer", room: "Schlafzimmer", type: "climate", online: true, active: false, value: "21°" },
  { id: "front-sensor", name: "Bewegung vorne", room: "Außen", type: "sensor", online: true, active: false, value: "96%" },
  { id: "garden-sensor", name: "Bewegung Garten", room: "Garten", type: "sensor", online: true, active: false, value: "44%" },
  { id: "tv", name: "Living TV", room: "Wohnzimmer", type: "media", online: true, active: false },
  { id: "front-lock", name: "Haustür", room: "Eingang", type: "lock", online: true, active: true, value: "Verriegelt" },
];

export const initialCameras: CameraDevice[] = [
  { id: "ring-front", name: "Haustür", provider: "Ring", location: "Eingang", online: true, armed: true, lastMotion: "Vor 18 Min." },
  { id: "ring-garden", name: "Garten", provider: "Ring", location: "Terrasse", online: true, armed: true, lastMotion: "Vor 2 Std." },
  { id: "blink-garage", name: "Garage", provider: "Blink", location: "Einfahrt", online: true, armed: true, lastMotion: "Gestern, 22:14" },
  { id: "blink-shed", name: "Gartenhaus", provider: "Blink", location: "Garten", online: false, armed: false, lastMotion: "Vor 3 Tagen" },
];

export const initialNotifications: NotificationItem[] = [
  { id: "n1", title: "PV-Überschuss", body: "Der Speicher ist bei 78 %. Überschussladen ist möglich.", time: "12:41", unread: true, level: "success" },
  { id: "n2", title: "Ring Haustür", body: "Bewegung erkannt. Keine Person länger als 10 Sekunden im Bild.", time: "12:22", unread: true, level: "info" },
  { id: "n3", title: "OliOS Core", body: "MCP Server und Home Assistant sind verbunden.", time: "11:58", unread: false, level: "success" },
];
