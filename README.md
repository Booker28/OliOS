# OliOS v0.7 – Live Core

OliOS is a local personal Life OS. The React UI never talks directly to Home Assistant. The local OliOS API on the Mac mini owns tokens, connectors, normalization and recommendations.

## Start

```bash
npm ci
cp .env.example .env.local
# Add HA_TOKEN to .env.local
npm run dev
```

Open the Vite URL shown in Terminal. Turbo starts both `apps/api` and `apps/web`.

## Data flow

Home Assistant → OliOS API → normalized services → React UI

Apple Health / iOS Shortcut → `POST /api/health/import` → local file on Mac mini → React UI

## Home Assistant entity mapping

Automatic detection is enabled. For sensors not recognized, add exact entity IDs to `apps/api/config/entity-map.json`. The correct home zone is `zone.zuhause`.
