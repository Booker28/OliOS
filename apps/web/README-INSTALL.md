# OliOS v0.3 – Installation

Diese Version ersetzt nur den Web-App-Stand innerhalb des bestehenden Monorepos.

## Zielordner auf deinem Mac

`/Users/Oli/OliOS/OliOS/OliOS/apps/web`

## Empfohlene Installation

1. Den aktuell laufenden Vite-Prozess im Terminal mit `Ctrl + C` beenden.
2. ZIP entpacken.
3. Im Terminal ausführen:

```bash
cd /Users/Oli/OliOS/OliOS/OliOS
cp -R apps/web/src apps/web/src-backup-v02
```

4. Aus dem entpackten Paket die Ordner/Dateien `src`, `public`, `index.html` und `.env.example` nach `apps/web/` kopieren und vorhandene Dateien ersetzen.
5. Danach:

```bash
cd /Users/Oli/OliOS/OliOS/OliOS
npm install
npm run dev
```

Vite zeigt anschließend den verwendeten Port an.

## Enthalten

- funktionierende Seiten-Navigation
- responsive Desktop-, Tablet- und Mobile-Oberfläche
- Mobile Bottom Dock und ausklappbare Navigation
- Energy Center
- Security Center für Ring/Blink-Vorbereitung
- Smart Home Räume und schaltbare Demo-Geräte
- Mobility, Health und Life Center
- erweiterter Oli-AI-Workspace
- Command Center mit `⌘ K`
- Notification Center
- Integrations-/Plugin-Ansicht
- Settings inklusive Remote-Access-Architektur
- installierbare Web-App-Grundlage (Manifest)
- API-Service-Schicht mit lokalem Fallback

## API-Konfiguration später

Für den sicheren Fernzugriff wird später in `apps/web/.env` gesetzt:

```bash
VITE_OLIOS_API_URL=https://DEINE-SICHERE-OLIOS-ADRESSE
```

Keine Router-Ports direkt öffnen. Der Fernzugriff wird über einen geschützten Gateway/VPN/Zero-Trust-Zugang aufgebaut.
