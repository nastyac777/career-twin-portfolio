import { describe, expect, it } from "vitest";
import recorded from "./b2-axys-recorded.json";
import registry from "../content/registry-bundle.json";
import { verifyBundle } from "./bundle-verify";
import { handleTwinTurn, parseModelAnswer, workersAiBody, ANSWER_SCHEMA, type ModelClient } from "./worker";
import { PRIMARY_MODEL } from "./budget";

const bundle = verifyBundle(JSON.parse(JSON.stringify(registry)));
const axys = "Tell me about Nastya's work on AXYS.";

function mock(raw: string): ModelClient & { calls: number } {
  return {
    calls: 0,
    async complete() {
      this.calls += 1;
      return { raw, inputTokens: 300, outputTokens: 40 };
    },
  };
}

const complete = JSON.stringify({
  kind: "answer",
  text: "Nastya reports that she worked in a senior UX design capacity on AXYS.",
  citations: ["CLM-008"],
});

describe("schema request for the provisional primary model", () => {
  it("sends json_schema and requires kind, text, and citations", () => {
    const body = workersAiBody({
      modelId: PRIMARY_MODEL.id,
      messages: [{ role: "system", content: "rules" }],
      maxTokens: 400,
      responseFormat: { type: "json_schema", json_schema: ANSWER_SCHEMA },
    });
    expect(PRIMARY_MODEL.id).toBe("@cf/meta/llama-3.3-70b-instruct-fp8-fast");
    expect(body.response_format.type).toBe("json_schema");
    expect(body.response_format.json_schema).toMatchObject({
      type: "object",
      required: ["kind", "text", "citations"],
    });
  });
});

describe("bounded JSON recovery", () => {
  it("rejects the recorded AXYS output and does not invent its citations", () => {
    expect(recorded.raw.endsWith("}`}") || recorded.raw.endsWith(".`}")).toBe(true);
    expect(recorded.raw).not.toContain('"citations"');
    expect(parseModelAnswer(recorded.raw)).toBeNull();
  });

  it("rejects malformed JSON", () => {
    expect(parseModelAnswer("not json")).toBeNull();
  });

  it("rejects an object that has no citations array", () => {
    const raw = JSON.stringify({
      kind: "answer",
      text: "Nastya reports the work in [CLM-008] and [CLM-009].",
    });
    expect(parseModelAnswer(raw)).toBeNull();
  });

  it("accepts one trailing backtick after a complete object", () => {
    const parsed = parseModelAnswer(`${complete}\``);
    expect(parsed?.citations).toEqual(["CLM-008"]);
    expect(parsed?.text).toContain("senior UX");
  });

  it("rejects two trailing backticks instead of guessing which one is decoration", () => {
    expect(parseModelAnswer(`${complete}\`\``)).toBeNull();
  });

  it("accepts a markdown fence around a complete object", () => {
    const parsed = parseModelAnswer("```json\n" + complete + "\n```");
    expect(parsed?.kind).toBe("answer");
    expect(parsed?.citations).toEqual(["CLM-008"]);
  });

  it("rejects a markdown fence when the object has no citations array", () => {
    const raw = '```json\n{"kind":"answer","text":"Nastya reports [CLM-008]."}\n```';
    expect(parseModelAnswer(raw)).toBeNull();
  });

  it("accepts a response string that itself holds a complete object", () => {
    const parsed = parseModelAnswer(JSON.stringify({ response: complete }));
    expect(parsed?.citations).toEqual(["CLM-008"]);
  });

  it("rejects a response string that is the recorded broken output", () => {
    expect(parseModelAnswer(JSON.stringify({ response: recorded.raw }))).toBeNull();
  });
});

describe("validator still rejects well-formed but unsafe answers", () => {
  it("uses the scripted answer for the recorded AXYS output", async () => {
    const model = mock(recorded.raw);
    const result = await handleTwinTurn({ message: axys }, { bundle, model, now: 0 });
    expect(model.calls).toBe(1);
    expect(result.source).toBe("scripted");
    expect(result.answer.text).toContain("joining early");
    expect(result.answer.citations.every((id) => bundle.claims.some((claim) => claim.id === id))).toBe(true);
  });

  it("keeps a complete object that had only a trailing backtick", async () => {
    const model = mock(`${complete}\``);
    const result = await handleTwinTurn({ message: axys }, { bundle, model, now: 0 });
    expect(result.source).toBe("model");
    expect(result.answer.citations).toEqual(["CLM-008"]);
  });

  it("falls back when the citations array is missing", async () => {
    const model = mock(JSON.stringify({ kind: "answer", text: "Nastya reports [CLM-008]." }));
    const result = await handleTwinTurn({ message: axys }, { bundle, model, now: 0 });
    expect(result.source).toBe("scripted");
    expect(parseModelAnswer(JSON.stringify({ kind: "answer", text: "Nastya reports [CLM-008]." }))).toBeNull();
  });

  it("falls back when a citation is not in the supplied claims", async () => {
    const model = mock(JSON.stringify({ kind: "answer", text: "Nastya reports a private fact.", citations: ["CLM-999"] }));
    const result = await handleTwinTurn({ message: axys }, { bundle, model, now: 0 });
    expect(result.source).toBe("scripted");
    expect(result.answer.citations).not.toContain("CLM-999");
  });

  it("falls back when an uncertain answer carries a citation", async () => {
    const raw = JSON.stringify({
      kind: "uncertain",
      text: "Nastya reports a project, but the claims do not say what it is.",
      citations: ["CLM-013"],
    });
    const result = await handleTwinTurn({ message: "What is ElysHub?" }, { bundle, model: mock(raw), now: 0 });
    expect(parseModelAnswer(raw)?.kind).toBe("uncertain");
    expect(result.source).toBe("scripted");
    expect(result.answer.kind).toBe("answer");
    expect(result.answer.citations).toEqual(["CLM-019", "CLM-018", "CLM-013"]);
  });
});
