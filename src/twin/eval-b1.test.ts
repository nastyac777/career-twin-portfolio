import { describe, expect, it } from "vitest";
import registry from "../content/registry-bundle.json";
import { createScriptedAgent, validateAnswer } from "./agent";
import { verifyBundle } from "./bundle-verify";
import { B1_EVAL } from "./eval-b1";
import { searchClaims } from "./tools";
import type { Turn } from "./types";

const bundle = verifyBundle(JSON.parse(JSON.stringify(registry)));
const agent = createScriptedAgent(bundle);
const PENDING = ["CLM-001", "CLM-002", "CLM-010", "CLM-012", "CLM-015"];

describe("B1 evaluation set on the scripted agent", () => {
  it.each(B1_EVAL)("$id $question", (item) => {
    const answer = agent.respond(item.question, []);
    expect(answer.kind).toBe(item.kind);
    expect(validateAnswer(answer, bundle).ok).toBe(true);
    expect(answer.citations.some((id) => PENDING.includes(id))).toBe(false);
    if (item.kind !== "answer") expect(answer.citations).toEqual([]);
    if (item.citeOnly) expect(item.citeOnly).toEqual(expect.arrayContaining(answer.citations));
    if (item.citeOneOf) expect(item.citeOneOf.some((id) => answer.citations.includes(id))).toBe(true);
    if (item.noPublicSource) expect(answer.text).not.toMatch(/public source|source supports/i);
    if (item.tentative) expect(answer.text).toMatch(/limited supporting detail/);
    if (item.kind === "answer") {
      expect(answer.citations.length).toBeGreaterThan(0);
      expect(answer.citations.length).toBeLessThanOrEqual(3);
      expect(answer.text).not.toMatch(/\b(verified|confirmed|records show)\b/i);
      for (const id of answer.citations) {
        const claim = bundle.claims.find((candidate) => candidate.id === id);
        expect(claim, id).toBeTruthy();
        expect(answer.text).toContain(claim!.text);
      }
    }
    if (item.rankBefore) {
      const ranked = searchClaims(bundle, item.question, 5).map((claim) => claim.id);
      const [first, second] = item.rankBefore;
      const a = ranked.indexOf(first);
      const b = ranked.indexOf(second);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(b === -1 || a < b).toBe(true);
    }
  });

  it("B1-MORE keeps a follow-up inside the approved claims", () => {
    const first = agent.respond("What design system work has Nastya done?", []);
    const history: Turn[] = [
      { role: "visitor", text: "What design system work has Nastya done?" },
      { role: "twin", text: first.text, answer: first },
    ];
    const second = agent.respond("Tell me more about that", history);
    expect(second.kind).toBe("answer");
    expect(validateAnswer(second, bundle).ok).toBe(true);
    expect(second.citations).toHaveLength(1);
    expect(first.citations).not.toContain(second.citations[0]);
    expect(second.citations.some((id) => PENDING.includes(id))).toBe(false);
    const claim = bundle.claims.find((candidate) => candidate.id === second.citations[0]);
    expect(second.text).toContain(claim!.text);
  });
});
