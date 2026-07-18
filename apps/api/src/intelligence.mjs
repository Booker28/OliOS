export function buildRecommendations({ energy, home, weather, health }) {
  const items = [];
  if (energy?.status === "live") {
    if (energy.solarKw !== null && energy.homeKw !== null && energy.solarKw - energy.homeKw > 2) items.push({ source:"energy", level:"success", title:"PV-Überschuss verfügbar", body:`Aktuell stehen etwa ${(energy.solarKw-energy.homeKw).toFixed(1)} kW über dem Hausverbrauch zur Verfügung.` });
    if (energy.gridKw !== null && energy.gridKw > 2) items.push({ source:"energy", level:"warning", title:"Erhöhter Netzbezug", body:`Das Haus bezieht aktuell ${energy.gridKw.toFixed(1)} kW aus dem Netz.` });
    if (energy.batteryPercent !== null && energy.batteryPercent < 25) items.push({ source:"energy", level:"warning", title:"Speicherstand niedrig", body:`Der Hausspeicher liegt bei ${Math.round(energy.batteryPercent)} Prozent.` });
    if (energy.dailyYieldKwh !== null) items.push({ source:"energy", level:"info", title:"PV-Ertrag heute", body:`Die Anlage hat heute ${energy.dailyYieldKwh.toFixed(1)} kWh erzeugt.` });
  }
  if (home?.status === "live" && home.openContacts?.length) items.push({ source:"home", level:"warning", title:"Öffnungen prüfen", body:`${home.openContacts.length} Tür- oder Fensterkontakt ist offen.` });
  if (home?.status === "live" && home.activeLights?.length > 5) items.push({ source:"home", level:"info", title:"Viele Lichter aktiv", body:`Aktuell sind ${home.activeLights.length} Lichter eingeschaltet.` });
  if (weather?.status === "live" && weather.precipitationProbability >= 60) items.push({ source:"weather", level:"info", title:"Regen wahrscheinlich", body:`Die Regenwahrscheinlichkeit liegt aktuell bei ${weather.precipitationProbability} Prozent.` });
  if (health?.status === "imported" && health.steps !== null && new Date(health.updatedAt).toDateString() === new Date().toDateString() && health.steps < 3000 && new Date().getHours() >= 15) items.push({ source:"health", level:"info", title:"Bewegung heute", body:`Bisher wurden ${health.steps.toLocaleString("de-DE")} Schritte importiert.` });
  return items.slice(0,5);
}

export function buildBriefing({ energy, home, weather, calendar, recommendations }) {
  const hour = new Date().getHours();
  const greeting = hour < 11 ? "Guten Morgen" : hour < 17 ? "Guten Tag" : "Guten Abend";
  const facts = [];
  if (energy?.status === "live" && energy.solarKw !== null) facts.push(`Die PV produziert aktuell ${energy.solarKw.toFixed(1)} kW.`);
  if (home?.status === "live" && home.openContacts?.length) facts.push(`${home.openContacts.length} Kontakt ist noch offen.`);
  if (weather?.status === "live" && weather.temperature !== null) facts.push(`Draußen sind es ${Math.round(weather.temperature)} Grad.`);
  if (calendar?.length) facts.push(`Der nächste erkannte Termin ist ${calendar[0].title}.`);
  return { greeting:`${greeting}, Oli.`, summary:facts.slice(0,3).join(" "), recommendations };
}
