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

## Automatic Apple Health sync

Health Auto Export sends scheduled REST API updates directly from the iPhone to an authenticated OliOS listener on the local network. No manual file upload is required.

See [`HEALTH_AUTO_EXPORT.md`](./HEALTH_AUTO_EXPORT.md) for the endpoint, secret configuration, payload, and iPhone automation steps.
