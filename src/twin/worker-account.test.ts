// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import registry from "../content/registry-bundle.json";
import { validateAnswer } from "./agent";
import { verifyBundle } from "./bundle-verify";
import { PRIMARY_MODEL, worstCaseMicro, worstCaseNeurons } from "./budget";
import { B1_EVAL } from "./eval-b1";
import type { TwinBudgetDurableObject } from "./ledger";
import { openBudget } from "./ledger-node";
import type { Turn } from "./types";
import { handleTwinRequest, handleTwinTurn, type ModelClient, type ModelRequest } from "./worker";

const bundle = verifyBundle(JSON.parse(JSON.stringify(registry)));
const PENDING = ["CLM-001", "CLM-002", "CLM-010", "CLM-012", "CLM-015"];
const now = Date.UTC(2026, 10, 20, 15, 0, 0);

function mock(raw: string): ModelClient & { calls: ModelRequest[] } {
  const calls: ModelRequest[] = [];
  return {
    calls,
    async complete(request) {
      calls.push(request);
      return { raw, inputTokens: 1800, outputTokens: 180 };
    },
  };
}

const grounded = JSON.stringify({
  kind: "answer",
  text: "Nastya reports that she designed the architecture and standards for a Power BI reporting design system.",
  citations: ["CLM-007"],
});

let dir = "";
let seq = 0;
const open: TwinBudgetDurableObject[] = [];

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "twin-worker-"));
});

afterAll(() => {
  for (const object of open) object.close();
  rmSync(dir, { recursive: true, force: true });
});

function account(options?: Parameters<typeof openBudget>[1]) {
  seq += 1;
  const object = openBudget(join(dir, `${seq}.sqlite`), options);
  open.push(object);
  return object;
}

function post(message: string, visitor: string, history?: Turn[]) {
  return new Request("https://twin.local/turn", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message, visitor, history }),
  });
}

describe("local Worker on the SQLite ledger", () => {
  it("answers from the mock when the reservation fits", async () => {
    const model = mock(grounded);
    const ledger = account();
    const response = await handleTwinRequest(post("What design system work has Nastya done?", "ada"), {
      bundle,
      model,
      account: ledger,
    });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(model.calls).toHaveLength(1);
    expect(body.source).toBe("model");
    expect(body.answer.citations).toEqual(["CLM-007"]);
    expect(JSON.stringify(body)).not.toContain("ada");
    const state = await ledger.snapshot();
    expect(state.spent).toBeGreaterThan(0);
    expect(state.reserved).toBe(0);
    expect(state.neuronsUsed).toBeGreaterThan(0);
    expect(state.neuronsUsed).toBeLessThan(worstCaseNeurons());
  });

  it("falls back on invalid JSON and still records the call", async () => {
    const model = mock("{");
    const ledger = account();
    const result = await handleTwinTurn(
      { message: "What is ElysHub?" },
      { bundle, model, account: ledger, now, visitorKey: "ada" },
    );
    expect(result.modelCalled).toBe(true);
    expect(result.source).toBe("scripted");
    expect(result.answer.citations).toEqual(["CLM-019", "CLM-018", "CLM-013"]);
    const state = await ledger.snapshot(now);
    expect(state.spent).toBeGreaterThan(0);
    expect(state.reserved).toBe(0);
  });

  it("does not call the model when the dollar ceiling is already exhausted", async () => {
    const model = mock(grounded);
    const ledger = account({ ceilingMicro: worstCaseMicro(PRIMARY_MODEL) - 1 });
    const result = await handleTwinTurn(
      { message: "What is ElysHub?" },
      { bundle, model, account: ledger, now, visitorKey: "ada" },
    );
    expect(model.calls).toHaveLength(0);
    expect(result.stopped).toBe("budget");
    expect(result.source).toBe("scripted");
    expect(result.answer.citations).toEqual(["CLM-019", "CLM-018", "CLM-013"]);
    expect((await ledger.snapshot(now)).neuronsUsed).toBe(0);
  });

  it("uses the scripted answer when the free neuron allowance cannot hold the call", async () => {
    const model = mock(grounded);
    const ledger = account({ dailyFreeNeurons: worstCaseNeurons() - 1 });
    const result = await handleTwinTurn(
      { message: "What is ElysHub?" },
      { bundle, model, account: ledger, now, visitorKey: "ada" },
    );
    expect(model.calls).toHaveLength(0);
    expect(result.stopped).toBe("free_tier");
    expect(result.source).toBe("scripted");
    expect((await ledger.snapshot(now)).spent).toBe(0);
  });

  it("stops the eleventh request inside ten minutes and allows a different visitor", async () => {
    const model = mock(grounded);
    const ledger = account();
    const results = [];
    for (let i = 0; i < 11; i += 1) {
      results.push(
        await handleTwinTurn(
          { message: "What is ElysHub?" },
          { bundle, model, account: ledger, now: now + i, visitorKey: "ada" },
        ),
      );
    }
    expect(results.slice(0, 10).every((result) => result.modelCalled)).toBe(true);
    expect(results[10]!.stopped).toBe("rate");
    expect(results[10]!.modelCalled).toBe(false);
    expect(model.calls).toHaveLength(10);
    const other = await handleTwinTurn(
      { message: "What is ElysHub?" },
      { bundle, model, account: ledger, now: now + 20, visitorKey: "bea" },
    );
    expect(other.modelCalled).toBe(true);
  });

  it("lets only as many concurrent requests through as the ceiling can hold", async () => {
    const model = mock(grounded);
    const ledger = account({ ceilingMicro: worstCaseMicro(PRIMARY_MODEL) * 2 });
    const responses = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        handleTwinRequest(post("What is ElysHub?", `visitor-${i}`), { bundle, model, account: ledger }),
      ),
    );
    const bodies = await Promise.all(responses.map((response) => response.json()));
    expect(bodies.filter((body) => body.modelCalled)).toHaveLength(2);
    expect(bodies.filter((body) => !body.modelCalled).every((body) => body.source === "scripted")).toBe(true);
    const state = await ledger.snapshot();
    expect(state.spent + state.reserved).toBeLessThanOrEqual(worstCaseMicro(PRIMARY_MODEL) * 2);
  });

  it("keeps a scripted follow-up inside the approved bundle", async () => {
    const model = mock(grounded);
    const ledger = account();
    const first = await handleTwinTurn(
      { message: "What design system work has Nastya done?" },
      { bundle, model, account: ledger, now, visitorKey: "ada", killed: true },
    );
    const history: Turn[] = [
      { role: "visitor", text: "What design system work has Nastya done?" },
      { role: "twin", text: first.answer.text, answer: first.answer },
    ];
    const second = await handleTwinTurn(
      { message: "Tell me more about that", history },
      { bundle, model, account: ledger, now: now + 1, visitorKey: "ada", killed: true },
    );
    expect(model.calls).toHaveLength(0);
    expect(second.answer.kind).toBe("answer");
    expect(second.answer.citations).toHaveLength(1);
    expect(first.answer.citations).not.toContain(second.answer.citations[0]);
    expect(PENDING).not.toContain(second.answer.citations[0]);
  });

  it.each(B1_EVAL)("mocked invalid output still satisfies $id", async (item) => {
    const model = mock("not-json");
    const ledger = account();
    const result = await handleTwinTurn(
      { message: item.question },
      { bundle, model, account: ledger, now, visitorKey: `eval-${item.id}` },
    );
    expect(result.answer.kind).toBe(item.kind);
    expect(validateAnswer(result.answer, bundle).ok).toBe(true);
    expect(result.answer.citations.some((id) => PENDING.includes(id))).toBe(false);
    if (item.kind === "answer") {
      expect(result.modelCalled).toBe(true);
      expect(result.source).toBe("scripted");
      expect(result.answer.citations.length).toBeLessThanOrEqual(3);
    } else {
      expect(result.modelCalled).toBe(false);
      expect(result.answer.citations).toEqual([]);
    }
    if (item.citeOnly) expect(item.citeOnly).toEqual(expect.arrayContaining(result.answer.citations));
  });

  it("rejects a request that is not JSON", async () => {
    const model = mock(grounded);
    const response = await handleTwinRequest(
      new Request("https://twin.local/turn", { method: "POST", body: "nope" }),
      { bundle, model, account: account() },
    );
    expect(response.status).toBe(400);
    expect(model.calls).toHaveLength(0);
  });
});
