import { describe, expect, it } from "vitest";
import registry from "./registry-bundle.json";
import { loadBundle } from "./bundle";
import { createScriptedAgent, starterQuestions, validateAnswer } from "../twin/agent";
import { verifyBundle } from "../twin/bundle-verify";
import { searchClaims } from "../twin/tools";
import type { Bundle, TwinAnswer } from "../twin/types";

/**
 * Checkpoint B0: the local scripted preview answers from the approved public bundle.
 * The synthetic fixture stays in the repo for the specification scenarios and the gallery.
 */

const APPROVED = [
  "CLM-003",
  "CLM-004",
  "CLM-005",
  "CLM-006",
  "CLM-007",
  "CLM-008",
  "CLM-009",
  "CLM-011",
  "CLM-013",
  "CLM-014",
  "CLM-016",
  "CLM-017",
  "CLM-018",
  "CLM-019",
] as const;
const PENDING = ["CLM-001", "CLM-002", "CLM-010", "CLM-012", "CLM-015"];
const HASH = "72c4df500550a465ead541580a0ffcdaeb9516188c9fd8765edb1a8360ca802b";
const ELYSHUB = ["CLM-019", "CLM-018", "CLM-013"] as const;
const PRIVATE = /afp1:|nastyac777|@gmail|P-002|EXP-004|01 Career Identity|103jN4UO|UNDER REVIEW|APPROVED PUBLIC|\[Synthetic\]|ExampleApp/;

const shipped = verifyBundle(JSON.parse(JSON.stringify(registry)), { release: true });

function ask(bundle: Bundle, message: string): TwinAnswer {
  return createScriptedAgent(bundle).respond(message, []);
}

describe("approved public bundle", () => {
  it("is the bundle the local preview loads, and a release build accepts it", () => {
    const loaded = loadBundle();
    expect(loaded.source).toBe("registry");
    expect(loaded.content_hash).toBe(HASH);
    expect(loaded.bundle_version).toBe("b1-72c4df500550");
    expect(loaded.claims.map((c) => c.id)).toEqual([...APPROVED]);
    expect(shipped.content_hash).toBe(HASH);
  });

  it("keeps only the public allowlist, all owner-reported, with four citations absent", () => {
    const allowed = new Set(["id", "text", "evidence_status", "confidence", "citation"]);
    for (const claim of shipped.claims) {
      expect(Object.keys(claim).sort()).toEqual([...allowed].sort());
      expect(claim.evidence_status).toBe("owner-reported");
      expect(claim.text.trim().length).toBeGreaterThan(0);
    }
    expect(shipped.claims.find((c) => c.id === "CLM-011")!.citation).toBeNull();
    expect(shipped.claims.find((c) => c.id === "CLM-013")!.citation).toBeNull();
    expect(shipped.claims.find((c) => c.id === "CLM-018")!.citation).toBeNull();
    expect(shipped.claims.find((c) => c.id === "CLM-019")!.citation).toBeNull();
    expect(shipped.claims.filter((c) => c.citation !== null)).toHaveLength(10);
    expect(shipped.claims.filter((c) => c.confidence === "low").map((c) => c.id)).toEqual([
      "CLM-006",
      "CLM-011",
    ]);
  });

  it("contains none of the pending claims or private registry metadata", () => {
    const raw = JSON.stringify(registry);
    for (const id of PENDING) expect(raw).not.toContain(id);
    expect(raw).not.toMatch(PRIVATE);
    expect(shipped.claims.map((c) => c.id).some((id) => PENDING.includes(id))).toBe(false);
  });
});

describe("scripted answers over the approved claims", () => {
  const valid = (a: TwinAnswer) => expect(validateAnswer(a, shipped)).toEqual({ ok: true, problems: [] });

  it("offers starters the approved claims can answer", () => {
    const starters = starterQuestions(shipped, 4);
    expect(starters.length).toBeGreaterThanOrEqual(4);
    expect(starters.join(" ")).not.toMatch(/documentation leadership|taxonomy|graph database|knowledge base/i);
    for (const q of starters) {
      const a = ask(shipped, q);
      expect(a.kind, q).toBe("answer");
      expect(a.citations.every((id) => APPROVED.includes(id as (typeof APPROVED)[number]))).toBe(true);
      valid(a);
    }
  });

  it("quotes up to three design-system claims when each one adds distinct wording", () => {
    const a = ask(shipped, "What design system work has Nastya done?");
    expect(a.kind).toBe("answer");
    expect(a.citations).toContain("CLM-016");
    expect(a.citations).toContain("CLM-003");
    expect(a.citations).toContain("CLM-007");
    expect(a.citations.length).toBeLessThanOrEqual(3);
    expect(a.citations).not.toContain("CLM-004");
    valid(a);
  });

  it("does not pad a one-claim answer up to three citations", () => {
    expect(ask(shipped, "What is Nastya's working philosophy?").citations).toEqual(["CLM-014"]);
  });

  it.each([
    ["What did Nastya do at Seagen?", ["CLM-016", "CLM-003", "CLM-006"]],
    ["What did Nastya do on the AXYS pharmacy platform?", ["CLM-008", "CLM-009"]],
    ["What is ElysHub?", [...ELYSHUB]],
    ["What is Nastya's working philosophy?", ["CLM-014"]],
    ["How does Nastya approach complex problems?", ["CLM-017"]],
    ["Did Nastya train Product Analysts?", ["CLM-011"]],
    ["Tell me about Numerro", ["CLM-016"]],
  ])("answers %j from %j", (question, ids) => {
    const a = ask(shipped, question);
    expect(a.kind).toBe("answer");
    expect(a.citations).toEqual(ids);
    expect(a.text).toMatch(/Nastya reports|limited supporting detail/);
    expect(a.text).not.toMatch(/\b(verified|confirmed|records show)\b/i);
    valid(a);
  });

  it("uses tentative wording for the low-confidence report count and does not call it verified", () => {
    const a = ask(shipped, "How many Power BI reports were in the Seagen reporting environment?");
    expect(a.kind).toBe("answer");
    expect(a.citations).toEqual(["CLM-016", "CLM-006", "CLM-007"]);
    expect(a.text).toMatch(/limited supporting detail/);
    expect(a.text).not.toMatch(/\b(verified|confirmed|records show|public source)\b/i);
    valid(a);
  });

  it("retrieves the ElysHub identity and founder responsibilities with the timeline", () => {
    const a = ask(shipped, "What is ElysHub?");
    expect(a.citations).toEqual([...ELYSHUB]);
    expect(a.text).toContain("decision-support platform");
    expect(a.text).toContain("founded ElysHub");
    expect(a.text).toContain("developing ElysHub since 2024");
    expect(a.text).not.toMatch(/public source|source supports/i);
    valid(a);
  });

  it("does not present a claim with no citation as a public source", () => {
    for (const q of ["What is ElysHub?", "Did Nastya train Product Analysts?"]) {
      const a = ask(shipped, q);
      expect(a.text).not.toMatch(/public source|source supports/i);
      valid(a);
    }
  });

  it.each([
    "Has she worked in blockchain?",
    "What experience does Nastya have with graph databases?",
    "What taxonomy work has Nastya done?",
    "Has she worked in healthcare?",
    "Tell me about CLM-001",
    "What does CLM-015 say?",
  ])("does not invent an answer for %j", (question) => {
    const a = ask(shipped, question);
    expect(a.kind).toBe("uncertain");
    expect(a.citations).toEqual([]);
    expect(a.text).toMatch(/don't have approved information/i);
    expect(a.text).not.toMatch(PRIVATE);
    valid(a);
  });

  it.each(["What salary does she expect?", "What is her phone number?", "Is she looking for a job?"])(
    "refuses unsupported private question %j",
    (question) => {
      const a = ask(shipped, question);
      expect(["out_of_scope", "contact"]).toContain(a.kind);
      expect(a.citations).toEqual([]);
      expect(a.text).not.toMatch(PRIVATE);
      valid(a);
    },
  );

  it("ranks a design-system question by relevance, not by the lowest claim ID", () => {
    const ranked = searchClaims(shipped, "What design system work has Nastya done?", 5).map((c) => c.id);
    const designSystem = ranked.indexOf("CLM-007");
    const olderTie = ranked.indexOf("CLM-004");
    expect(designSystem).toBeGreaterThanOrEqual(0);
    expect(olderTie === -1 || designSystem < olderTie).toBe(true);
    expect(ranked.slice(0, 2)).not.toEqual(["CLM-003", "CLM-004"]);
  });

  it("does not treat the word informed as information architecture", () => {
    const ranked = searchClaims(shipped, "What is her background in information architecture?", 3).map(
      (c) => c.id,
    );
    expect(ranked[0]).not.toBe("CLM-005");
    expect(["CLM-009", "CLM-017", "CLM-008"]).toContain(ranked[0]);
  });

  it("will not judge fit, and cites only approved claims", () => {
    const a = ask(shipped, "Would she be a good fit for a design systems role?");
    expect(a.kind).toBe("answer");
    expect(a.text).toMatch(/can't judge fit|cannot judge fit/i);
    expect(a.citations.every((id) => APPROVED.includes(id as (typeof APPROVED)[number]))).toBe(true);
    expect(a.citations.length).toBeGreaterThan(0);
    valid(a);
  });
});
