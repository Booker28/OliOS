const clean = (value) => typeof value === "string" && value.trim() ? value.trim() : null;

export function readNovaConfig(env = process.env) {
  const apiKey = clean(env.OPENAI_API_KEY);
  const textModel = clean(env.OPENAI_TEXT_MODEL);
  const realtimeModel = clean(env.OPENAI_REALTIME_MODEL);
  const voice = clean(env.OPENAI_VOICE);
  const errorCategory = !apiKey ? "missing_api_key" : !textModel ? "missing_text_model" : null;
  return {
    credentials: { apiKey },
    textModel,
    realtimeModel,
    voice,
    configured: Boolean(apiKey && textModel),
    available: Boolean(apiKey && textModel),
    textConfigured: Boolean(apiKey && textModel),
    realtimeConfigured: Boolean(apiKey && realtimeModel),
    voiceConfigured: Boolean(apiKey && realtimeModel && voice),
    errorCategory,
  };
}

export function safeNovaConfig(config) {
  return {
    configured: config.configured,
    available: config.available,
    textConfigured: config.textConfigured,
    realtimeConfigured: config.realtimeConfigured,
    voiceConfigured: config.voiceConfigured,
    textModel: config.textModel,
    realtimeModel: config.realtimeModel,
    voice: config.voice,
    errorCategory: config.errorCategory,
  };
}
