import type { Bundle } from "./types";
import { handleTwinRequest, type BudgetAccount, type ModelClient } from "./worker";

/**
 * Server entry for /api/talk. The browser never supplies the visitor key or a model.
 * Scripted mode refuses before any model client is used.
 */
export async function talkResponse(
  request: Request,
  deps: {
    mode: "scripted" | "ai";
    bundle: Bundle;
    model: ModelClient | null;
    account?: BudgetAccount;
    visitorKey: string;
    now?: number;
    killed?: boolean;
  },
): Promise<Response> {
  if (deps.mode !== "ai") return Response.json({ error: "unavailable" }, { status: 403 });
  if (!deps.model || !deps.account) return Response.json({ error: "unavailable" }, { status: 503 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  const record = payload && typeof payload === "object" ? (payload as { message?: unknown; history?: unknown }) : {};
  const clean = new Request(request.url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: record.message, history: record.history, visitor: deps.visitorKey }),
  });
  return handleTwinRequest(clean, {
    bundle: deps.bundle,
    model: deps.model,
    account: deps.account,
    killed: deps.killed,
    now: deps.now,
  });
}
