import { timingSafeEqual } from "node:crypto";

export class HealthValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "HealthValidationError";
  }
}

export function authorizedHealthImport(authorizationHeader, expectedToken) {
  if (!expectedToken) return false;
  const supplied = String(authorizationHeader || "").replace(/^Bearer\s+/i, "");
  const expected = Buffer.from(expectedToken);
  const actual = Buffer.from(supplied);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

const numberField = (input, key, min, max) => {
  const value = input[key];
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new HealthValidationError(`${key} must be a number between ${min} and ${max}`);
  }
  return parsed;
};

const timestamp = (value, key) => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new HealthValidationError(`${key} must be a valid timestamp`);
  return parsed.toISOString();
};

const workouts = (value) => {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new HealthValidationError("workouts must be an array");
  if (value.length > 100) throw new HealthValidationError("workouts must contain at most 100 entries");
  return value.map((workout, index) => {
    if (!workout || typeof workout !== "object" || Array.isArray(workout)) {
      throw new HealthValidationError(`workouts[${index}] must be an object`);
    }
    const type = String(workout.type || "").trim();
    if (!type || type.length > 100) throw new HealthValidationError(`workouts[${index}].type is required`);
    return {
      type,
      start: timestamp(workout.start, `workouts[${index}].start`),
      end: timestamp(workout.end, `workouts[${index}].end`),
      durationMinutes: numberField(workout, "durationMinutes", 0, 1440),
      activeEnergyKcal: numberField(workout, "activeEnergyKcal", 0, 20_000),
    };
  });
};

const metric = (metrics, name) => metrics.find((item) => item?.name === name);
const qty = (point) => Number(point?.qty ?? point?.Avg);
const sumMetric = (metrics, name) => {
  const values = metric(metrics, name)?.data || [];
  const total = values.reduce((sum, point) => Number.isFinite(qty(point)) ? sum + qty(point) : sum, 0);
  return values.length ? total : null;
};
const latestMetric = (metrics, names) => {
  const entry = names.map((name) => metric(metrics, name)).find(Boolean);
  const point = entry?.data?.at(-1);
  const value = qty(point);
  return Number.isFinite(value) ? value : null;
};
const sleepMetric = (metrics) => {
  const points = metric(metrics, "sleep_analysis")?.data || [];
  const latest = points.at(-1);
  const aggregate = Number(latest?.totalSleep ?? latest?.asleep);
  if (Number.isFinite(aggregate)) return aggregate;
  const asleepStates = new Set(["Asleep", "Core", "REM", "Deep", "Unspecified"]);
  const total = points.reduce((sum, point) => asleepStates.has(point?.value) && Number.isFinite(qty(point)) ? sum + qty(point) : sum, 0);
  return points.length ? total : null;
};
const haeTimestamp = (payload) => {
  const dates = [
    ...(payload.data?.metrics || []).flatMap((item) => item?.data || []).flatMap((point) => [point?.date, point?.endDate, point?.sleepEnd]),
    ...(payload.data?.workouts || []).flatMap((workout) => [workout?.end, workout?.start]),
  ].filter(Boolean).map((value) => new Date(value)).filter((value) => !Number.isNaN(value.getTime()));
  return dates.length ? new Date(Math.max(...dates.map((value) => value.getTime()))).toISOString() : null;
};

function normalizeHealthAutoExport(input, now) {
  const metrics = Array.isArray(input.data?.metrics) ? input.data.metrics : [];
  const exportedWorkouts = Array.isArray(input.data?.workouts) ? input.data.workouts : [];
  const normalized=normalizeHealthImport({
    source: "Health Auto Export",
    sampleAt: haeTimestamp(input),
    steps: sumMetric(metrics, "step_count"),
    restingHeartRate: latestMetric(metrics, ["resting_heart_rate"]),
    sleepHours: sleepMetric(metrics),
    activeEnergyKcal: sumMetric(metrics, "active_energy"),
    weightKg: latestMetric(metrics, ["weight_&_body_mass", "body_mass", "weight"]),
    workouts: exportedWorkouts.map((workout) => ({
      type: workout.name,
      start: workout.start,
      end: workout.end,
      durationMinutes: Number.isFinite(Number(workout.duration)) ? Number(workout.duration) / 60 : null,
      activeEnergyKcal: workout.activeEnergyBurned?.qty ?? workout.activeEnergy?.qty ?? null,
    })),
  }, now);
  normalized.importKinds=[...(metrics.length?["metrics"]:[]),...(exportedWorkouts.length?["workouts"]:[])];
  return normalized;
}

export function normalizeHealthImport(input, now = new Date()) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HealthValidationError("Health import body must be a JSON object");
  }
  if (input.data && typeof input.data === "object") return normalizeHealthAutoExport(input, now);
  const normalized = {
    status: "imported",
    source: String(input.source || "Health Auto Export / local import").slice(0, 120),
    updatedAt: now.toISOString(),
    sampleAt: timestamp(input.sampleAt, "sampleAt"),
    steps: numberField(input, "steps", 0, 200_000),
    restingHeartRate: numberField(input, "restingHeartRate", 20, 250),
    sleepHours: numberField(input, "sleepHours", 0, 24),
    activeEnergyKcal: numberField(input, "activeEnergyKcal", 0, 30_000),
    weightKg: numberField(input, "weightKg", 20, 500),
    workouts: workouts(input.workouts),
  };
  const hasMetrics=["steps","restingHeartRate","sleepHours","activeEnergyKcal","weightKg"].some((key)=>normalized[key]!==null);
  normalized.importKinds=Array.isArray(input.importKinds)?input.importKinds:[...(hasMetrics?["metrics"]:[]),...(normalized.workouts.length?["workouts"]:[])];
  const hasData = ["steps", "restingHeartRate", "sleepHours", "activeEnergyKcal", "weightKg"].some((key) => normalized[key] !== null) || normalized.workouts.length > 0;
  if (!hasData) throw new HealthValidationError("Health import must include at least one supported metric or workout");
  return normalized;
}

export function mergeHealthImports(previous, incoming) {
  const merged = {...incoming};
  if (previous) {
    for (const key of ["steps", "restingHeartRate", "sleepHours", "activeEnergyKcal", "weightKg"]) {
      if (merged[key] === null) merged[key] = previous[key] ?? null;
    }
    if (!merged.sampleAt) merged.sampleAt = previous.sampleAt || null;
    if (!merged.workouts.length) merged.workouts = Array.isArray(previous.workouts) ? previous.workouts : [];
  }
  merged.sync={...(previous?.sync||{})};
  for(const kind of incoming.importKinds||[]){
    if(["metrics","workouts"].includes(kind))merged.sync[kind]={status:"valid",updatedAt:incoming.updatedAt,sampleAt:incoming.sampleAt||null};
  }
  delete merged.importKinds;
  return merged;
}

export function healthSnapshot(raw, now = Date.now(), staleAfterMs = 36 * 60 * 60 * 1000) {
  const updatedAt = timestamp(raw?.updatedAt, "updatedAt");
  const importedAt = updatedAt ? new Date(updatedAt).getTime() : 0;
  return {
    ...raw,
    status: importedAt && now - importedAt <= staleAfterMs ? "imported" : "stale",
    updatedAt,
    workouts: Array.isArray(raw?.workouts) ? raw.workouts : [],
    sync: raw?.sync || {metrics:null,workouts:null},
  };
}

export function unavailableHealthSnapshot() {
  return {
    status: "not_connected",
    source: "Apple Health",
    updatedAt: null,
    sampleAt: null,
    steps: null,
    restingHeartRate: null,
    sleepHours: null,
    activeEnergyKcal: null,
    weightKg: null,
    workouts: [],
    sync: {metrics:null,workouts:null},
  };
}
