import { MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS, PRIMARY_MODEL } from "./budget";
import { workersAiBody, type ModelClient, type ModelRequest, type ModelResult } from "./worker";

/** The Workers AI binding. A binding is a permission, so the Worker source holds no API token. */
export interface WorkersAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

/**
 * Server-only client. It reads credentials from the process environment and never from the page.
 * Missing or malformed credentials return null so the route can say the model is unavailable.
 * A network failure is a generic error so the account id in the request URL is not rethrown.
 */
export function workersAiClient(
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch = fetch,
): ModelClient | null {
  const token = (env.CLOUDFLARE_API_TOKEN ?? "").trim();
  const account = (env.CLOUDFLARE_ACCOUNT_ID ?? "").trim();
  if (!/^[A-Za-z0-9_-]{20,}$/.test(token) || !/^[a-f0-9]{32}$/.test(account)) return null;
  return {
    async complete(request: ModelRequest) {
      if (request.modelId !== PRIMARY_MODEL.id) throw new Error("unexpected model");
      let response: Response;
      try {
        response = await fetchImpl(
          `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${request.modelId}`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
            body: JSON.stringify(workersAiBody(request)),
          },
        );
      } catch {
        throw new Error("workers_ai_unavailable");
      }
      const body = (await response.json()) as {
        success?: boolean;
        result?: { response?: unknown; usage?: { prompt_tokens?: number; completion_tokens?: number } };
      };
      if (!response.ok || body.success === false) throw new Error("workers_ai_unavailable");
      const payload = body.result?.response;
      const input = body.result?.usage?.prompt_tokens;
      const output = body.result?.usage?.completion_tokens;
      return {
        raw: typeof payload === "string" ? payload : JSON.stringify(payload ?? null),
        inputTokens: typeof input === "number" && input > 0 ? input : MAX_INPUT_TOKENS,
        outputTokens: typeof output === "number" && output > 0 ? output : MAX_OUTPUT_TOKENS,
      };
    },
  };
}

function tokensFrom(usage: { prompt_tokens?: number; completion_tokens?: number } | undefined): Pick<ModelResult, "inputTokens" | "outputTokens"> {
  const input = usage?.prompt_tokens;
  const output = usage?.completion_tokens;
  return {
    inputTokens: typeof input === "number" && input > 0 ? input : MAX_INPUT_TOKENS,
    outputTokens: typeof output === "number" && output > 0 ? output : MAX_OUTPUT_TOKENS,
  };
}

/**
 * Production model client. `env.AI.run` returns the model result, not the REST envelope.
 * A missing binding returns null. A thrown binding error becomes the existing unavailable error,
 * which the request handler turns into the scripted answer.
 */
export function workersAiBinding(ai: WorkersAiBinding | undefined): ModelClient | null {
  if (!ai) return null;
  return {
    async complete(request: ModelRequest) {
      if (request.modelId !== PRIMARY_MODEL.id) throw new Error("unexpected model");
      let result: unknown;
      try {
        result = await ai.run(request.modelId, workersAiBody(request));
      } catch {
        throw new Error("workers_ai_unavailable");
      }
      const record = result && typeof result === "object" ? (result as { response?: unknown; usage?: { prompt_tokens?: number; completion_tokens?: number } }) : {};
      const payload = record.response ?? result;
      return {
        raw: typeof payload === "string" ? payload : JSON.stringify(payload ?? null),
        ...tokensFrom(record.usage),
      };
    },
  };
}
