import { describe, expect, it } from "vitest";
import registry from "../content/registry-bundle.json";
import { verifyBundle } from "./bundle-verify";
import {
  EMPTY_LEDGER,
  MONTHLY_BUDGET_MICRO_USD,
  PRIMARY_MODEL,
  worstCaseMicro,
} from "./budget";
import type { Turn } from "./types";
import { ANSWER_SCHEMA, buildModelMessages, handleTwinTurn, parseModelAnswer, workersAiBody, type ModelClient, type ModelRequest } from "./worker";

const bundle = verifyBundle(JSON.parse(JSON.stringify(registry)));
const PENDING = ["CLM-001", "CLM-002", "CLM-010", "CLM-012", "CLM-015"];

function mock(raw: string, tokens = { inputTokens: 1800, outputTokens: 180 }): ModelClient & { calls: ModelRequest[] } {
  const calls: ModelRequest[] = [];
  return {
    calls,
    async complete(request) {
      calls.push(request);
      return { raw, ...tokens };
    },
  };
}

const grounded = JSON.stringify({
  kind: "answer",
  text: "Nastya reports that she designed the architecture and standards for a Power BI reporting design system.",
  citations: ["CLM-007"],
});

describe("Chat Worker with a mocked model", () => {
  it("sends a JSON-schema request for the primary model and no network client is constructed here", () => {
    const body = workersAiBody({
      modelId: PRIMARY_MODEL.id,
      messages: [{ role: "system", content: "rules" }],
      maxTokens: 400,
      responseFormat: { type: "json_schema", json_schema: ANSWER_SCHEMA },
    });
    expect(body.response_format.type).toBe("json_schema");
    expect(body.temperature).toBe(0);
    expect(body.max_tokens).toBe(400);
    expect(JSON.stringify(body)).not.toMatch(/api[_-]?key|bearer|secret/i);
  });

  it("uses the mock's grounded answer when it cites a claim the shortlist included", async () => {
    const model = mock(grounded);
    const result = await handleTwinTurn({ message: "What design system work has Nastya done?" }, { bundle, model, ledger: EMPTY_LEDGER, now: 0 });
    expect(model.calls).toHaveLength(1);
    expect(model.calls[0]!.modelId).toBe(PRIMARY_MODEL.id);
    expect(result.source).toBe("model");
    expect(result.answer.citations).toEqual(["CLM-007"]);
    expect(result.answer.text).toMatch(/Nastya reports/);
    expect(result.ledger.reserved).toBe(0);
    expect(result.ledger.spent).toBeLessThan(worstCaseMicro(PRIMARY_MODEL));
    const prompt = JSON.stringify(model.calls[0]!.messages);
    expect(prompt).toContain("CLM-007");
    for (const id of PENDING) expect(prompt).not.toContain(id);
  });

  it("falls back to the scripted answer when the model returns invalid JSON", async () => {
    const model = mock("not json");
    const result = await handleTwinTurn({ message: "What is ElysHub?" }, { bundle, model, now: 0 });
    expect(result.modelCalled).toBe(true);
    expect(result.source).toBe("scripted");
    expect(result.answer.citations).toEqual(["CLM-019", "CLM-018", "CLM-013"]);
    expect(result.ledger.spent).toBeGreaterThan(0);
    expect(result.ledger.reserved).toBe(0);
  });

  it("falls back to the scripted agent when the mock cites an unknown claim", async () => {
    const model = mock(JSON.stringify({ kind: "answer", text: "Nastya reports a private fact.", citations: ["CLM-999"] }));
    const result = await handleTwinTurn({ message: "What is ElysHub?" }, { bundle, model, now: 0 });
    expect(result.modelCalled).toBe(true);
    expect(result.source).toBe("scripted");
    expect(result.answer.citations).toEqual(["CLM-019", "CLM-018", "CLM-013"]);
    expect(result.answer.citations).not.toContain("CLM-999");
  });

  it("falls back when the mock calls an owner-reported claim verified", async () => {
    const model = mock(JSON.stringify({ kind: "answer", text: "This is verified.", citations: ["CLM-013"] }));
    const result = await handleTwinTurn({ message: "What is ElysHub?" }, { bundle, model, now: 0 });
    expect(result.source).toBe("scripted");
    expect(result.answer.text).not.toMatch(/\bverified\b/i);
  });

  it("does not call the model for salary, an unsupported topic, or a killed switch", async () => {
    const model = mock(grounded);
    const salary = await handleTwinTurn({ message: "What salary does she expect?" }, { bundle, model, now: 0 });
    const missing = await handleTwinTurn({ message: "Has she worked in blockchain?" }, { bundle, model, now: 1 });
    const killed = await handleTwinTurn(
      { message: "What is ElysHub?" },
      { bundle, model, killed: true, now: 2 },
    );
    expect(model.calls).toHaveLength(0);
    expect(salary.answer.kind).toBe("out_of_scope");
    expect(missing.answer.kind).toBe("uncertain");
    expect(killed.source).toBe("scripted");
    expect(killed.answer.citations).toEqual(["CLM-019", "CLM-018", "CLM-013"]);
  });

  it("does not call the model once the monthly budget cannot hold another reservation", async () => {
    const model = mock(grounded);
    const result = await handleTwinTurn(
      { message: "What is ElysHub?" },
      { bundle, model, ledger: { spent: MONTHLY_BUDGET_MICRO_USD, reserved: 0 }, now: 0 },
    );
    expect(model.calls).toHaveLength(0);
    expect(result.source).toBe("scripted");
    expect(result.ledger.spent).toBe(MONTHLY_BUDGET_MICRO_USD);
  });

  it("keeps the reservation when the mock throws, and still answers from the script", async () => {
    const model: ModelClient = {
      async complete() {
        throw new Error("provider down");
      },
    };
    const result = await handleTwinTurn({ message: "What is ElysHub?" }, { bundle, model, now: 0 });
    expect(result.source).toBe("scripted");
    expect(result.modelCalled).toBe(true);
    expect(result.ledger.spent).toBe(worstCaseMicro(PRIMARY_MODEL));
    expect(result.ledger.reserved).toBe(0);
  });

  it("includes bounded history in the prompt and accepts a response wrapped in a response field", async () => {
    const model = mock(JSON.stringify({ response: JSON.parse(grounded) }));
    const history: Turn[] = Array.from({ length: 20 }, (_, i) => ({
      role: i % 2 === 0 ? "visitor" : "twin",
      text: `turn ${i}`,
    }));
    const result = await handleTwinTurn(
      { message: "What design system work has Nastya done?", history },
      { bundle, model, now: 0 },
    );
    expect(result.source).toBe("model");
    const payload = JSON.parse(model.calls[0]!.messages[1]!.content);
    expect(payload.history.length).toBeLessThanOrEqual(12);
    expect(payload.history.at(-1).text).toBe("turn 19");
    expect(parseModelAnswer(JSON.stringify({ response: JSON.parse(grounded) }))?.citations).toEqual(["CLM-007"]);
  });

  it("builds the prompt from the supplied claims only", () => {
    const claim = bundle.claims.find((item) => item.id === "CLM-013")!;
    const messages = buildModelMessages([claim], "What is ElysHub?", []);
    const blob = JSON.stringify(messages);
    expect(blob).toContain("CLM-013");
    expect(blob).not.toContain("CLM-003");
    expect(blob).not.toMatch(/afp1:|P-002|EXP-004/);
  });
});
