# Automatic Apple Health sync

OliOS receives Apple Health data automatically from Health Auto Export over the local network. Normal operation does not require manual file uploads or a Shortcut.

## Local endpoint

- URL: `http://MAC_MINI_LAN_IP:8788/api/health/import`
- Method: `POST`
- Content type: `application/json`
- Authentication: `Authorization: Bearer HEALTH_IMPORT_TOKEN`
- Network scope: local LAN only

The health listener exposes only the import route. The main OliOS API remains bound to `127.0.0.1`.

## Mac mini configuration

Generate a dedicated secret:

```bash
openssl rand -hex 32
```

Add it to the repository-root `.env.local`:

```env
HEALTH_IMPORT_TOKEN=PASTE_THE_GENERATED_SECRET
HEALTH_IMPORT_HOST=0.0.0.0
HEALTH_IMPORT_PORT=8788
```

Restart `npm run dev`. Do not reuse `HA_TOKEN`, commit the secret, or place it in a URL.

Allow inbound TCP port `8788` only on the trusted local network. Do not forward this port on the router.

## Health Auto Export setup

On the iPhone:

1. Install Health Auto Export and grant read permission only for the required Apple Health categories.
2. Enable iOS **Background App Refresh** for Health Auto Export.
3. In Health Auto Export, open **Automated Exports**, choose **New Automation**, then **REST API**.
4. Create an automation named `OliOS Health Metrics`.
5. Set the URL to `http://MAC_MINI_LAN_IP:8788/api/health/import`.
6. Select JSON and export version 2.
7. Select **Health Metrics** and only:
   - Step Count
   - Resting Heart Rate
   - Active Energy
   - Sleep Analysis
   - Weight & Body Mass, when available
8. Select **Today**, enable data and sleep summarization, and group by day.
9. Set a recurring cadence such as every 2 hours.
10. Add the header `Authorization` with value `Bearer HEALTH_IMPORT_TOKEN`.
11. Enable the automation.
12. Create a second REST API automation named `OliOS Workouts` using the same URL and header.
13. Select **Workouts**, export version 2, date range **Today**, and the same recurring cadence.
14. Disable workout routes. OliOS does not accept or retain GPS route data.
15. Use Health Auto Export's test action once, then confirm the OliOS Health page shows the latest sync time.

Health Auto Export background execution is scheduled by iOS rather than guaranteed at an exact minute. Health data is unavailable to apps while the iPhone is locked, and Low Power Mode or disabled Background App Refresh can delay a run. OliOS marks the import stale after 36 hours.

## Accepted Health Auto Export payload

OliOS accepts Health Auto Export's JSON v2 envelope:

```json
{
  "data": {
    "metrics": [
      {
        "name": "step_count",
        "units": "count",
        "data": [{"qty": 8500, "date": "2026-07-18 18:00:00 +0200"}]
      }
    ],
    "workouts": [
      {
        "id": "workout-id",
        "name": "Running",
        "start": "2026-07-18 07:00:00 +0200",
        "end": "2026-07-18 07:30:00 +0200",
        "duration": 1800,
        "activeEnergyBurned": {"qty": 350, "units": "kcal"}
      }
    ]
  }
}
```

Supported metric names are `step_count`, `resting_heart_rate`, `active_energy`, `sleep_analysis`, and weight variants. Unknown metrics are ignored. Invalid supported values return HTTP `400`; missing or incorrect authentication returns `401`.

The official Health Auto Export documentation covers [REST API automations](https://help.healthyapps.dev/en/health-auto-export/automations/rest-api/), [JSON metrics](https://help.healthyapps.dev/en/health-auto-export/export-format/health-metrics/), and [workout JSON](https://help.healthyapps.dev/en/health-auto-export/export-format/workouts/).

## Optional fallback

An iOS Shortcut may send the normalized JSON format to the same authenticated endpoint, but this is only a fallback. It is not required for scheduled Health Auto Export operation.
