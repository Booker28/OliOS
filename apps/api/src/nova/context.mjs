const status = (snapshot) => ({
  status: snapshot?.status || "unavailable",
  updatedAt: snapshot?.updatedAt || null,
});

export function buildNovaContext({ home, energy, health, vehicle, commute, localTime = new Date() }) {
  const now = localTime instanceof Date ? localTime : new Date(localTime);
  if (Number.isNaN(now.getTime())) throw new TypeError("localTime must be a valid date");
  return {
    localTime: now.toISOString(),
    home: {
      ...status(home),
      peopleHome: home?.peopleHome ?? null,
      activeLights: home?.activeLights?.length ?? null,
      openContacts: home?.openContacts?.length ?? null,
    },
    energy: {
      ...status(energy),
      homeKw: energy?.homeKw ?? null,
      solarKw: energy?.solarKw ?? null,
      gridKw: energy?.gridKw ?? null,
      batteryPercent: energy?.batteryPercent ?? null,
      dailyYieldKwh: energy?.dailyYieldKwh ?? null,
    },
    health: {
      ...status(health),
      sampleAt: health?.sampleAt || null,
      steps: health?.steps ?? null,
      restingHeartRate: health?.restingHeartRate ?? null,
      activeEnergyKcal: health?.activeEnergyKcal ?? null,
      sleepHours: health?.sleepHours ?? null,
      weightKg: health?.weightKg ?? null,
      workoutCount: health?.workouts?.length ?? null,
    },
    mobility: {
      ...status(vehicle),
      batteryPercent: vehicle?.batteryPercent ?? null,
      electricRangeKm: vehicle?.electricRangeKm ?? null,
      charging: vehicle?.charging ?? null,
      chargingPowerKw: vehicle?.chargingPowerKw ?? null,
      odometerKm: vehicle?.odometerKm ?? null,
      doorsOpen: vehicle?.doorsOpen ?? null,
      windowsOpen: vehicle?.windowsOpen ?? null,
      lockState: vehicle?.lockState ?? null,
      climateState: vehicle?.climateState ?? null,
    },
    commute: {
      defaultDirection: commute?.defaultDirection || null,
      homeToWork: derivedRoute(commute?.routes?.home_to_work),
      workToHome: derivedRoute(commute?.routes?.work_to_home),
    },
  };
}

const derivedRoute = (route) => route ? {
  origin: route.direction==="home_to_work"?"home":"work",
  destination: route.direction==="home_to_work"?"work":"home",
  durationMinutes: route.currentDurationMinutes ?? null,
  normalDurationMinutes: route.normalDurationMinutes ?? null,
  delayMinutes: route.delayMinutes ?? null,
  distanceKm: route.distanceKm ?? null,
  trafficState: route.trafficState || "unavailable",
  freshness: route.freshness || "unavailable",
  updatedAt: route.updatedAt || null,
} : null;
