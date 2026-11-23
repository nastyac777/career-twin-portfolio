import { describe, expect, it } from "vitest";
import registry from "../content/registry-bundle.json";
import { verifyBundle } from "./bundle-verify";
import { openBudget } from "./ledger-node";
import { talkResponse } from "./talk-api";
import type { ModelClient } from "./worker";

const bundle = verifyBundle(JSON.parse(JSON.stringify(registry)));

function post(message: string, extra: Record<string, unknown> = {}) {
  return new Request("https://twin.local/api/talk", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message, visitor: "browser-chosen", ...extra }),
  });
}

function model(raw: string): ModelClient & { calls: number } {
  return {
    calls: 0,
    async complete() {
      this.calls += 1;
      return { raw, inputTokens: 20, outputTokens: 10 };
    },
  };
}

describe("talk API", () => {
  it("does not call a model while the mode is scripted", async () => {
    const client = model("{}");
    const account = openBudget(":memory:");
    const response = await talkResponse(post("What is ElysHub?"), {
      mode: "scripted",
      bundle,
      model: client,
      account,
      visitorKey: "server-visitor",
    });
    account.close();
    expect(response.status).toBe(403);
    expect(client.calls).toBe(0);
    const body = await response.json();
    expect(body.error).toBe("unavailable");
    expect(JSON.stringify(body)).not.toContain("server-visitor");
    expect(JSON.stringify(body)).not.toContain("browser-chosen");
  });

  it("stays unavailable when AI mode has no model client", async () => {
    const account = openBudget(":memory:");
    const response = await talkResponse(post("What is ElysHub?"), {
      mode: "ai",
      bundle,
      model: null,
      account,
      visitorKey: "server-visitor",
    });
    account.close();
    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error).toBe("unavailable");
  });

  it("returns a valid model answer without the visitor key or a pending claim", async () => {
    const client = model(
      JSON.stringify({
        kind: "answer",
        text: "Nastya reports the approved ElysHub claim.",
        citations: ["CLM-018"],
      }),
    );
    const account = openBudget(":memory:");
    const response = await talkResponse(post("What is ElysHub?"), {
      mode: "ai",
      bundle,
      model: client,
      account,
      visitorKey: "server-visitor",
    });
    account.close();
    expect(client.calls).toBe(1);
    const body = await response.json();
    expect(body.source).toBe("model");
    expect(body.answer.citations).toEqual(["CLM-018"]);
    expect(body.answer.text).toMatch(/Nastya reports/);
    expect(JSON.stringify(body)).not.toMatch(/CLM-001|server-visitor|browser-chosen|afp1:/);
  });

  it("replaces an unknown citation with the scripted fallback", async () => {
    const client = model(
      JSON.stringify({ kind: "answer", text: "A private claim.", citations: ["CLM-001"] }),
    );
    const account = openBudget(":memory:");
    const response = await talkResponse(post("What is ElysHub?"), {
      mode: "ai",
      bundle,
      model: client,
      account,
      visitorKey: "server-visitor",
    });
    account.close();
    const body = await response.json();
    expect(body.source).toBe("scripted");
    expect(body.modelCalled).toBe(true);
    expect(JSON.stringify(body.answer.citations)).not.toContain("CLM-001");
  });

  it("does not call the model when the kill switch is on", async () => {
    const client = model(
      JSON.stringify({ kind: "answer", text: "Nastya reports it.", citations: ["CLM-018"] }),
    );
    const account = openBudget(":memory:");
    const response = await talkResponse(post("What is ElysHub?"), {
      mode: "ai",
      bundle,
      model: client,
      account,
      visitorKey: "server-visitor",
      killed: true,
    });
    account.close();
    const body = await response.json();
    expect(client.calls).toBe(0);
    expect(body.source).toBe("scripted");
    expect(body.modelCalled).toBe(false);
  });

  it("names a rate limit without calling the model again after the cap", async () => {
    const client = model(
      JSON.stringify({ kind: "answer", text: "Nastya reports it.", citations: ["CLM-018"] }),
    );
    const account = openBudget(":memory:");
    const now = Date.UTC(2026, 10, 21, 12, 0, 0);
    for (let i = 0; i < 10; i += 1) {
      await talkResponse(post("What is ElysHub?"), {
        mode: "ai",
        bundle,
        model: client,
        account,
        visitorKey: "server-visitor",
        now,
      });
    }
    const blocked = await talkResponse(post("What is ElysHub?"), {
      mode: "ai",
      bundle,
      model: client,
      account,
      visitorKey: "server-visitor",
      now: now + 1,
    });
    account.close();
    const body = await blocked.json();
    expect(body.stopped).toBe("rate");
    expect(body.source).toBe("scripted");
    expect(body.modelCalled).toBe(false);
    expect(client.calls).toBe(10);
  });
});
