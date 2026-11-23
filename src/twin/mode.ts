/** Explicit opt-in only. Any other value, including "true", stays on the scripted agent. */
export function readTwinMode(env: Record<string, string | undefined>): "scripted" | "ai" {
  return env.TWIN_AI === "1" ? "ai" : "scripted";
}
