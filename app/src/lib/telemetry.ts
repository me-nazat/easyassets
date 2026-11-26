export function recordTelemetry(event: string, metadata?: Record<string, string | number | boolean>) {
  if (process.env.NODE_ENV === "test") return;
  const payload = {
    ts: new Date().toISOString(),
    event,
    ...(metadata ?? {}),
  };
  console.info("[EasyAssets]", JSON.stringify(payload));
}
