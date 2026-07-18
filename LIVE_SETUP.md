# OliOS Live Setup

1. Create a local environment file in the OliOS root:

```bash
cp .env.example .env.local
```

2. Edit `.env.local`:

```env
HA_URL=http://homeassistant.local:8123
HA_TOKEN=YOUR_LONG_LIVED_ACCESS_TOKEN
```

Create the token in Home Assistant under your user profile > Security > Long-lived access tokens.

3. Restart the Vite development server completely:

```bash
npm run dev
```

OliOS polls Home Assistant every 30 seconds. It never falls back to fabricated energy values. Missing values appear as `—`.

The correct home zone for later presence features is `zone.zuhause`. `zone.home` must not be used.
