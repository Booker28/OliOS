# Start OliOS Live

1. In the OliOS folder run `npm ci`.
2. Run `cp .env.example .env.local`.
3. Open `.env.local` and paste your Home Assistant long-lived token after `HA_TOKEN=`.
4. Start both backend and frontend:

```bash
npm run dev
```

The API starts on `127.0.0.1:8787`; Vite normally starts on `5173` or the next free port.

No energy values are fabricated. Missing or unrecognized sensors appear as `—`.

## Apple Health quick test

After OliOS is running, a local import can be tested with:

```bash
curl -X POST http://127.0.0.1:8787/api/health/import \
  -H 'Content-Type: application/json' \
  -d '{"steps":6500,"restingHeartRate":58,"sleepHours":7.2,"activeEnergyKcal":530}'
```

The real iPhone automation will later send the same fields through an iOS Shortcut or Health export app to the local endpoint.
