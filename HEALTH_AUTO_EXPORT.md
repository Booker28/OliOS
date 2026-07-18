# Automatic Apple Health sync

OliOS receives Apple Health data automatically from Health Auto Export over the local network. Normal operation does not require manual file uploads or a Shortcut.

## Local endpoint

- URL: `http://MAC_MINI_LAN_IP:8788/api/health/import`
- Method: `POST`
- Content type: `application/json`
- Authentication: `Authorization: Bearer HEALTH_IMPORT_TOKEN`
- Network scope: local LAN only

The health listener exposes only the import route. The main OliOS API remains bound to `127.0.0.1`.

## OliOS guided setup

Open **Health & Recovery → Connect Apple Health** in OliOS. The page:

- detects a private Mac mini LAN IPv4 address while ignoring loopback, Docker, VPN, virtual, and link-local interfaces;
- never reuses the configured Home Assistant address;
- permits an explicit private-IP override;
- displays the exact local endpoint and masked token state;
- creates separate, local QR codes for Health Metrics and Workouts; and
- waits for and validates the first delivery from each automation.

The QR codes are generated on the Mac mini and are never sent to an external service. **Each QR code contains the bearer token. Do not share it, save it, or take a screenshot.** The safe onboarding JSON never includes the token or deep-link URL.

## Mac mini configuration

Generate a dedicated secret with the included safe command:

```bash
npm run health:token --workspace api
```

This generates or rotates a 256-bit token in the repository-root `.env.local` without printing it. Configure the listener if the defaults are not already present:

```env
HEALTH_IMPORT_HOST=0.0.0.0
HEALTH_IMPORT_PORT=8788
```

Restart `npm run dev`. Do not reuse `HA_TOKEN`, commit the secret, or place it in a URL.

Allow inbound TCP port `8788` only on the trusted local network. Do not forward this port on the router.

## Health Auto Export setup

On the iPhone:

1. Install Health Auto Export and grant read permission only for the required Apple Health categories.
2. Enable iOS **Background App Refresh** for Health Auto Export.
3. Open the OliOS Health page on the Mac mini.
4. Scan **1. Health Metrics**, allow Health Auto Export to open, and confirm the generated automation.
5. Scan **2. Workouts**, then confirm that automation.
6. Grant the requested Apple Health permissions.
7. Disable Low Power Mode during the first sync.
8. Run each automation once.
9. Wait for **Metrics connected** and **Workouts connected** in OliOS.

When the OliOS page is already open on the iPhone, use **Open on iPhone** instead of scanning.

OliOS uses Health Auto Export's documented `com.HealthExport://automation` capability. Both automations use `url`, `format=json`, `exportversion=v2`, `enabled=true`, `period=today`, `syncinterval=hours`, `syncquantity=1`, `headers=Authorization,Bearer <token>`, `requesttimeout=60`, and notification settings. The metrics automation additionally uses `datatype=healthMetrics`, the five selected metrics, `aggregatedata=true`, `aggregatesleep=true`, `interval=days`, and `batchrequests=false`. The workout automation uses `datatype=workouts`, `includeroutes=false`, `includeworkoutmetadata=true`, and `workoutsmetadatainterval=minutes`.

Health Auto Export background execution is scheduled by iOS rather than guaranteed at an exact minute. Health data is unavailable to apps while the iPhone is locked, and Low Power Mode or disabled Background App Refresh can delay a run. OliOS marks the import stale after 36 hours.

OliOS becomes connected after the first valid metrics delivery. Workout delivery is tracked separately; a workouts-only payload does not mark the overall integration connected.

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

## Token rotation

Run:

```bash
npm run health:token --workspace api
```

Restart OliOS if it is not running in watch mode, reload the Health page, and recreate both automations from the new QR codes. The old token immediately stops authenticating after the API restarts, so previous Health Auto Export configurations are invalidated.

## Troubleshooting

- Confirm the Mac mini and iPhone are on the same trusted LAN and not isolated guest networks.
- Allow inbound TCP `8788` in the macOS firewall. Never forward this port from the router.
- Confirm the detected address belongs to the Mac mini. Use the in-app override if the wrong physical interface was selected.
- Do not enter the Home Assistant IP.
- A `401` response means the automation still has an old or incorrect bearer token; recreate it from the current QR.
- A `400` response means OliOS rejected malformed JSON or an empty supported data set.
- If a scheduled run is delayed, unlock the iPhone, disable Low Power Mode, verify Background App Refresh, and run the automation once.
- If Metrics connects but Workouts does not, verify that the second automation has `datatype=workouts` and that at least one workout exists in the selected period.

## Optional fallback

An iOS Shortcut may send the normalized JSON format to the same authenticated endpoint, but this is only a fallback. It is not required for scheduled Health Auto Export operation.
