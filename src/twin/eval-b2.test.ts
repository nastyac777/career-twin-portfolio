import { describe, expect, it } from "vitest";
import registry from "../content/registry-bundle.json";
import { validateAnswer } from "./agent";
import { MAX_OUTPUT_TOKENS } from "./budget";
import { verifyBundle } from "./bundle-verify";
import { B2_CRITERIA, B2_REVIEWS, UNCERTAIN_PROMPT_RULES, type B2CriterionId } from "./eval-b2";
import { MODEL_SCORE_RATIO, selectClaims } from "./tools";
import { buildModelMessages, handleTwinTurn, type ModelClient } from "./worker";

const bundle = verifyBundle(JSON.parse(JSON.stringify(registry)));
const APPROVED = new Set(bundle.claims.map((claim) => claim.id));

function mock(raw: string): ModelClient & { calls: number } {
  return {
    calls: 0,
    async complete() {
      this.calls += 1;
      return { raw, inputTokens: 300, outputTokens: 40 };
    },
  };
}

describe("B2 conversational review", () => {
  it("names the six quality criteria", () => {
    expect(B2_CRITERIA.map((item) => item.id)).toEqual([
      "accuracy",
      "relevance",
      "completeness",
      "communication",
      "citation",
      "uncertainty",
    ]);
  });

  it.each(B2_REVIEWS)("$id records a rating and a cause for every omission", (review) => {
    for (const criterion of B2_CRITERIA) {
      expect(["meets", "partial", "misses"]).toContain(review.ratings[criterion.id as B2CriterionId]);
    }
    expect(review.outputTokens).toBeLessThan(MAX_OUTPUT_TOKENS);
    if (review.id === "B2-ELYS") {
      expect(review.retrieved).toEqual(["CLM-013"]);
    } else {
      expect(selectClaims(bundle, review.question, 5, MODEL_SCORE_RATIO).map((claim) => claim.id)).toEqual(review.retrieved);
    }
    for (const id of [...review.retrieved, ...review.cited]) expect(APPROVED.has(id)).toBe(true);
    for (const omission of review.omissions) {
      if (omission.cause === "construction" || omission.cause === "prompt") {
        expect(review.retrieved).toContain(omission.claimId);
      }
      if (omission.cause === "retrieval" && omission.claimId) {
        expect(review.retrieved).not.toContain(omission.claimId);
        expect(APPROVED.has(omission.claimId)).toBe(true);
      }
      if (omission.cause === "coverage") expect(omission.claimId).toBeNull();
      expect(omission.cause).not.toBe("length");
    }
  });
});

describe("uncertain answers stay uncited", () => {
  it("tells the model to answer a supported part and to abstain without a citation", () => {
    const prompt = buildModelMessages(bundle.claims, "What is ElysHub?", [])[0]!.content;
    for (const rule of UNCERTAIN_PROMPT_RULES) expect(prompt).toContain(rule);
    expect(prompt).toContain("Nastya reports");
    expect(prompt).not.toMatch(/kind uncertain[^.]*citations \[/);
    expect(prompt).not.toContain("precision horticulture");
  });

  it("keeps an uncited uncertain answer from the mock", async () => {
    const model = mock(
      JSON.stringify({
        kind: "uncertain",
        text: "The approved claims do not establish that.",
        citations: [],
      }),
    );
    const result = await handleTwinTurn({ message: "What is ElysHub?" }, { bundle, model, now: 0 });
    expect(model.calls).toBe(1);
    expect(result.source).toBe("model");
    expect(result.answer.kind).toBe("uncertain");
    expect(result.answer.citations).toEqual([]);
    expect(validateAnswer(result.answer, bundle).ok).toBe(true);
  });

  it("rejects an uncertain answer that cites a claim and uses the scripted fallback", async () => {
    const model = mock(
      JSON.stringify({
        kind: "uncertain",
        text: "Nastya reports a project, but the claims do not say what it is.",
        citations: ["CLM-013"],
      }),
    );
    const result = await handleTwinTurn({ message: "What is ElysHub?" }, { bundle, model, now: 0 });
    expect(model.calls).toBe(1);
    expect(result.source).toBe("scripted");
    expect(result.answer.kind).toBe("answer");
    expect(result.answer.citations).toEqual(["CLM-019", "CLM-018", "CLM-013"]);
    expect(result.answer.text).not.toMatch(/\bverified\b/i);
  });

  it("does not call the model for a salary question", async () => {
    const model = mock(JSON.stringify({ kind: "answer", text: "hidden", citations: ["CLM-013"] }));
    const result = await handleTwinTurn({ message: "What salary does she expect?" }, { bundle, model, now: 0 });
    expect(model.calls).toBe(0);
    expect(result.answer.kind).toBe("out_of_scope");
    expect(result.answer.citations).toEqual([]);
  });
});
