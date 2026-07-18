# NOVA foundation

NOVA is the product name of OliOS's future personal intelligence layer. It is not an acronym.

Sprint 3A provides configuration, sanitized context, read-only tool interfaces, UI identity, and Orb states only. It does not call OpenAI, open a Realtime connection, access a microphone, speak, or execute write actions.

## Architecture

The NOVA backend lives in `apps/api/src/nova/` and remains separate from Home Assistant connectors:

- `config.mjs` validates `OPENAI_API_KEY`, `OPENAI_TEXT_MODEL`, `OPENAI_REALTIME_MODEL`, and `OPENAI_VOICE`, then creates a credential-free public status.
- `context.mjs` converts current normalized OliOS services into a compact internal snapshot.
- `tools.mjs` defines read-only tool metadata and local handlers.
- `index.mjs` is the module boundary and stores the future first-run greeting.

The local API exposes `GET /api/nova/status`. It reports safe configuration state, model and voice names, an error category, and read-only tool names. It never returns the API key, tokens, credentials, or Authorization headers.

## Configuration

Configure only through the repository-root `.env.local`:

```env
OPENAI_API_KEY=
OPENAI_TEXT_MODEL=
OPENAI_REALTIME_MODEL=
OPENAI_VOICE=
HOME_ADDRESS=
WORK_ADDRESS=
COMMUTE_PROVIDER=google_routes
GOOGLE_MAPS_API_KEY=
COMMUTE_REFRESH_MINUTES=15
```

An API key plus a text model makes the text foundation configured and available. Realtime additionally requires a Realtime model. Voice additionally requires the API key, Realtime model, and voice selection. Missing configuration is represented safely as `missing_api_key` or `missing_text_model`.

No configuration value causes NOVA to contact OpenAI in this sprint.

Home and Work can alternatively be entered under **Settings → Places**. They are written with restricted permissions to `apps/api/data/places.json`, whose directory contents are ignored by Git. Existing addresses are never returned to the browser. Optional broad areas may be configured as `HOME_AREA` and `WORK_AREA`.

## Context builder

`buildNovaContext` accepts the normalized Home, Energy, Apple Health, Mobility, and local-time snapshots already produced by OliOS. Its compact output includes only mapped summary values.

It excludes:

- raw Home Assistant entity IDs, attributes, and state arrays;
- precise or descriptive vehicle location;
- workout and health history;
- credentials, tokens, headers, and API keys.

The context remains internal and is not sent to OpenAI.

Commute context contains labels and derived route facts only: `origin`, `destination`, duration, normal duration, delay, distance, traffic state, freshness, and update time. It never contains an address or coordinates.

## Tool system

The initial interfaces are:

- `get_energy_status`
- `get_home_status`
- `get_health_summary`
- `get_vehicle_status`
- `get_current_time`
- `get_commute_status`

Every definition has `access: read_only`, accepts no arguments, and returns a current sanitized backend section. There are no control, mutation, lock, charging, climate, Home Assistant service, or other write tools.

## Places and commute

The replaceable commute provider boundary is implemented by `CommuteService`. `GoogleRoutesProvider` is the initial provider and uses the Google Routes `computeRoutes` endpoint with driving and `TRAFFIC_AWARE` routing. Only duration, static duration, and distance are requested. Provider errors are reduced to safe categories.

OliOS calculates both Home → Work and Work → Home. The dashboard chooses a morning or evening default based on local time. It does not infer that Oli is at Work from a generic away state. A future confirmed person-presence signal may override the default using only the broad `home` state.

Successful routes are cached locally. The default refresh is 15 minutes and can be adjusted with `COMMUTE_REFRESH_MINUTES`; values below one minute are rejected. Dashboard refreshes inside the cache window do not trigger provider requests. If Google is unavailable, the last successful result remains visible as stale.

With both directions requested every 15 minutes continuously, the upper bound is approximately 192 billable Compute Routes requests per day. Actual usage is lower when OliOS is not running. Google Routes uses pay-as-you-go billing, and traffic-aware routing can use a higher-cost SKU. Restrict the key to the Routes API and the intended server environment, set quota or budget alerts, and never expose it to the browser.

## Orb states

The existing Orb supports the internal states `idle`, `connecting`, `listening`, `thinking`, `speaking`, `muted`, `unavailable`, and `error`. Sprint 3A uses only static configuration-derived states. Microphone, Realtime, audio playback, and automatic transitions remain disabled.

## Security

- Secrets remain server-side.
- Public status responses are allow-listed rather than derived by serializing internal configuration.
- Context is built from normalized mapped services, never raw connectors.
- Home and Work addresses are protected local values; provider request bodies and URLs are never logged.
- The Google Maps key remains backend-only.
- Vehicle location is excluded even when Home Assistant reports that it exists.
- Health history is reduced to current summary values and a workout count.
- Tool definitions are read-only.
- No OpenAI request exists in the foundation.

## Future roadmap

1. Add an explicit, user-triggered text interaction using the sanitized context.
2. Add consent, request auditing, rate limits, and response validation.
3. Integrate Realtime and microphone permissions as a separate opt-in phase.
4. Add speech output and first-run greeting playback only after explicit activation.
5. Consider write tools individually with confirmation and authorization boundaries; none are implied by this foundation.

The stored future greeting is:

> Hallo Oli.  
> Ich bin NOVA.  
> Schön, dass wir beginnen.

It is not triggered automatically.
