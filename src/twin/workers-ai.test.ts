import { describe, expect, it, vi } from "vitest";
import { PRIMARY_MODEL } from "./budget";
import { workersAiBinding, workersAiClient } from "./workers-ai";

const token = "a".repeat(40);
const account = "ab".repeat(16);

describe("workers AI client", () => {
  it("returns null and does not fetch when credentials are missing", () => {
    const fetchImpl = vi.fn();
    expect(workersAiClient({}, fetchImpl)).toBeNull();
    expect(workersAiClient({ CLOUDFLARE_API_TOKEN: token }, fetchImpl)).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sends the token only to the server request and substitutes the token ceiling when usage is missing", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify({ success: true, result: { response: "{\"kind\":\"uncertain\",\"text\":\"Unsure.\",\"citations\":[]}" } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const client = workersAiClient({ CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account }, fetchImpl);
    const result = await client!.complete({
      modelId: PRIMARY_MODEL.id,
      messages: [{ role: "system", content: "test" }],
      maxTokens: 400,
      responseFormat: { type: "json_schema", json_schema: { type: "object" } },
    });
    expect(result.inputTokens).toBe(2500);
    expect(result.outputTokens).toBe(400);
    expect(JSON.stringify(result)).not.toContain(token);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain(account);
    expect(url).toContain(PRIMARY_MODEL.id);
    expect((init.headers as Record<string, string>).Authorization).toBe(`Bearer ${token}`);
  });

  it("uses the AI binding without a token and keeps the token ceiling when usage is absent", async () => {
    let model = "";
    const client = workersAiBinding({
      run: async (id) => {
        model = id;
        return { response: "{\"kind\":\"uncertain\",\"text\":\"Unsure.\",\"citations\":[]}" };
      },
    });
    const result = await client!.complete({
      modelId: PRIMARY_MODEL.id,
      messages: [{ role: "system", content: "test" }],
      maxTokens: 400,
      responseFormat: { type: "json_schema", json_schema: { type: "object" } },
    });
    expect(model).toBe(PRIMARY_MODEL.id);
    expect(result.inputTokens).toBe(2500);
    expect(result.outputTokens).toBe(400);
    expect(JSON.stringify(result)).not.toMatch(/Bearer|CLOUDFLARE_API_TOKEN/);
    expect(workersAiBinding(undefined)).toBeNull();
  });
});
