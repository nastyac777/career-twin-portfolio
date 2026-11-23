import { loadBundle } from "../content/bundle";
import { createScriptedAgent } from "../twin/agent";
import { readTwinMode } from "../twin/mode";
import { talkResponse } from "../twin/talk-api";
import type { Bundle } from "../twin/types";
import { edgeAddress, productionVisitorKey } from "../twin/visitor";
import { workersAiBinding, type WorkersAiBinding } from "../twin/workers-ai";
import { durableAccount, TwinBudgetObject } from "./budget-object";

export { TwinBudgetObject };

export interface AssetBinding {
  fetch(request: Request): Promise<Response>;
}

export interface BudgetNamespace {
  idFromName(name: string): string;
  get(id: string): { fetch(request: Request): Promise<Response> };
}

export interface TwinEnv {
  TWIN_AI?: string;
  TWIN_KILL?: string;
  /** Server secret. Set with `wrangler secret put`. Never put the value in wrangler.jsonc. */
  TWIN_VISITOR_KEY?: string;
  AI?: WorkersAiBinding;
  TWIN_BUDGET?: BudgetNamespace;
  ASSETS?: AssetBinding;
}

const BUDGET_NAME = "twin-budget";

function scripted(bundle: Bundle, message: string): Response {
  const answer = createScriptedAgent(bundle).respond(typeof message === "string" ? message : "", []);
  return Response.json({ answer, source: "scripted", modelCalled: false, stopped: null });
}

/**
 * Static assets for every path except /api/talk. The talk route reuses talkResponse.
 * TWIN_AI must be exactly "1" before a model binding is used. Storage, identity, and
 * binding failures return the scripted answer.
 */
export async function handleWorkerRequest(request: Request, env: TwinEnv, now = Date.now()): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/talk") {
    if (!env.ASSETS) return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(request);
  }
  if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405 });

  const bundle = loadBundle();
  const mode = readTwinMode({ TWIN_AI: env.TWIN_AI });
  if (mode !== "ai") return talkResponse(request, { mode, bundle, model: null, visitorKey: "unused" });

  const raw = await request.text();
  let message = "";
  let history: unknown;
  try {
    const parsed = JSON.parse(raw) as { message?: unknown; history?: unknown };
    if (!parsed || typeof parsed !== "object" || typeof parsed.message !== "string") {
      return Response.json({ error: "invalid_json" }, { status: 400 });
    }
    message = parsed.message;
    history = parsed.history;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const address = edgeAddress(request.headers);
  const secret = env.TWIN_VISITOR_KEY ?? "";
  const model = workersAiBinding(env.AI);
  if (!model || !env.TWIN_BUDGET || secret.length < 16 || !address) return scripted(bundle, message);

  try {
    const visitorKey = await productionVisitorKey(secret, address, now);
    const stub = env.TWIN_BUDGET.get(env.TWIN_BUDGET.idFromName(BUDGET_NAME));
    const clean = new Request(request.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message, history }),
    });
    return await talkResponse(clean, {
      mode,
      bundle,
      model,
      account: durableAccount(stub),
      visitorKey,
      killed: env.TWIN_KILL === "1",
      now,
    });
  } catch {
    return scripted(bundle, message);
  }
}

export default {
  fetch(request: Request, env: TwinEnv): Promise<Response> {
    return handleWorkerRequest(request, env);
  },
};
