const definition = (name, description) => ({
  name,
  description,
  access: "read_only",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
});

export const NOVA_TOOL_DEFINITIONS = [
  definition("get_energy_status", "Return the current normalized energy status."),
  definition("get_home_status", "Return the current normalized home status."),
  definition("get_health_summary", "Return the current compact health summary."),
  definition("get_vehicle_status", "Return the current normalized vehicle status without location."),
  definition("get_commute_status", "Return derived commute times without addresses or coordinates."),
  definition("get_current_time", "Return the current local time."),
];

export function createNovaTools({ getContext, now = () => new Date() }) {
  return {
    get_energy_status: async () => (await getContext()).energy,
    get_home_status: async () => (await getContext()).home,
    get_health_summary: async () => (await getContext()).health,
    get_vehicle_status: async () => (await getContext()).mobility,
    get_commute_status: async () => (await getContext()).commute,
    get_current_time: async () => ({ localTime: now().toISOString() }),
  };
}
