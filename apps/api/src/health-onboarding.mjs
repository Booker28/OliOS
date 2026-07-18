import os from "node:os";
import net from "node:net";

export const HEALTH_METRICS = [
  "Step Count",
  "Resting Heart Rate",
  "Active Energy",
  "Sleep Analysis",
  "Weight & Body Mass",
];

const ignoredInterface = /docker|veth|br-|bridge|utun|tun|tap|vpn|vmnet|vbox|awdl|llw|loopback/i;

export function isPrivateIpv4(address) {
  if (net.isIP(address) !== 4) return false;
  const [a,b] = address.split(".").map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export function detectLanIpv4(interfaces = os.networkInterfaces(), {override, excludedAddresses = []} = {}) {
  if (override) {
    if (!isPrivateIpv4(override) || excludedAddresses.includes(override)) throw new Error("LAN IP override must be a private Mac mini IPv4 address");
    return {address:override,source:"override"};
  }
  const candidates = Object.entries(interfaces).flatMap(([name,entries]) =>
    ignoredInterface.test(name) ? [] : (entries || [])
      .filter((entry) => entry.family === "IPv4" && !entry.internal && isPrivateIpv4(entry.address) && !excludedAddresses.includes(entry.address))
      .map((entry) => ({address:entry.address,name})),
  );
  candidates.sort((a,b) => {
    const preferred = (name) => /^(en0|en1|eth0|ethernet|wi-?fi)$/i.test(name) ? 0 : 1;
    return preferred(a.name)-preferred(b.name) || a.name.localeCompare(b.name);
  });
  return candidates[0] ? {address:candidates[0].address,source:"detected",interface:candidates[0].name} : {address:null,source:"unavailable"};
}

export function maskToken(token) {
  return token ? "••••••••" : "Not configured";
}

export function buildHealthAutoExportDeepLink({type,lanIp,port=8788,token}) {
  if (!["metrics","workouts"].includes(type)) throw new Error("Unknown Health Auto Export automation type");
  if (!isPrivateIpv4(lanIp)) throw new Error("A private Mac mini LAN IPv4 address is required");
  if (!token) throw new Error("HEALTH_IMPORT_TOKEN is not configured");
  const params=new URLSearchParams({
    name:type==="metrics"?"OliOS Health Metrics":"OliOS Workouts",
    url:`http://${lanIp}:${port}/api/health/import`,
    format:"json",
    exportversion:"v2",
    enabled:"true",
    period:"today",
    syncinterval:"hours",
    syncquantity:"1",
    headers:`Authorization,Bearer ${token}`,
    requesttimeout:"60",
    notifyonupdate:"true",
    notifywhenrun:"false",
    datatype:type==="metrics"?"healthMetrics":"workouts",
  });
  if(type==="metrics"){
    params.set("metrics",HEALTH_METRICS.join(","));
    params.set("aggregatedata","true");
    params.set("aggregatesleep","true");
    params.set("interval","days");
    params.set("batchrequests","false");
  }else{
    params.set("includeroutes","false");
    params.set("includeworkoutmetadata","true");
    params.set("workoutsmetadatainterval","minutes");
  }
  return `com.HealthExport://automation?${params.toString()}`;
}

export function buildSafeOnboardingConfig({network,port,token,health}) {
  const metricsSync=health?.sync?.metrics || null;
  const workoutsSync=health?.sync?.workouts || null;
  return {
    localOnly:true,
    network,
    importPort:port,
    endpointPath:"/api/health/import",
    endpoint:network.address?`http://${network.address}:${port}/api/health/import`:null,
    selectedMetrics:HEALTH_METRICS,
    token:{configured:Boolean(token),masked:maskToken(token)},
    qrAvailable:Boolean(network.address&&token),
    connection:{
      status:metricsSync?"connected":health?.status==="stale"?"stale":"waiting",
      fullyConnected:Boolean(metricsSync),
      lastSuccessfulSync:health?.updatedAt || null,
      freshness:health?.status || "not_connected",
      metrics:metricsSync,
      workouts:workoutsSync,
    },
  };
}
