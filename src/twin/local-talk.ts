import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { loadBundle } from "../content/bundle";
import { openBudget } from "./ledger-node";
import { readTwinMode } from "./mode";
import { talkResponse } from "./talk-api";
import { workersAiClient } from "./workers-ai";

/**
 * Dev-server handler for POST /api/talk. The static site has no adapter, so this is not a
 * deployed route. It reads credentials only from the environment passed in.
 */
export async function handleLocalTalk(request: Request, env: Record<string, string | undefined>): Promise<Response> {
  const mode = readTwinMode(env);
  const bundle = loadBundle();
  if (mode !== "ai") {
    return talkResponse(request, { mode, bundle, model: null, visitorKey: "local-preview" });
  }
  const model = workersAiClient(env);
  if (!model) return talkResponse(request, { mode, bundle, model: null, visitorKey: "local-preview" });
  const dir = join(process.cwd(), ".local");
  mkdirSync(dir, { recursive: true });
  const account = openBudget(join(dir, "twin-budget.sqlite"));
  try {
    return await talkResponse(request, {
      mode,
      bundle,
      model,
      account,
      visitorKey: "local-preview",
      killed: env.TWIN_KILL === "1",
    });
  } finally {
    account.close();
  }
}
