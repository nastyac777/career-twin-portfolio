import type { Bundle, Claim, UiAction } from "./types";

/**
 * The only tools the MVP 1 agent has (SPEC-TWIN-001 section 7). All are read-only and bundle-only.
 * None can send anything (REQ-CONTACT-002). A test pins this list.
 */
export const TOOL_NAMES = ["search_claims", "get_claim", "suggest_questions", "offer_contact"] as const;

export const MAX_SEARCH_RESULTS = 5;

const STOPWORDS = new Set(
  (
    "a an the and or of in on at to for with from by as is are was were be been being it its this that " +
    "these those i me my you your she her hers he his they them their we our who whom whose which what " +
    "when where why how do does did done doing has have had having can could would should will shall " +
    "may might must any anything something some more most much many very also ever s t about tell " +
    "describe please make made approach work worked working works experience role good fit ok yes no " +
    "nastya synthetic example fictional called there their then than so if but not into over under " +
    "kind type thing things lot"
  ).split(" "),
);

/** Light stemmer: drop a trailing "s", then keep the first five characters. Crude on purpose. */
function stem(token: string): string {
  let t = token;
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) t = t.slice(0, -1);
  return t.slice(0, 5);
}

const SYNONYMS: Record<string, string[]> = {
  leade: ["led", "lead"],
  lead: ["led"],
  led: ["lead"],
  write: ["docum"],
  writi: ["docum"],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, " ")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

export interface Scored {
  claim: Claim;
  score: number;
}
export interface Retrieval {
  scored: Scored[]; // best first, ties by id
  contentTokens: number;
  coverage: number; // matched query tokens / content tokens for the best claim, 0 to 1
}

/** Deterministic keyword retrieval over the bundle. Internal helper behind `search_claims`. */
export function retrieve(bundle: Bundle, query: string): Retrieval {
  const queryStems = [...new Set(tokenize(query).map(stem))];
  if (queryStems.length === 0) return { scored: [], contentTokens: 0, coverage: 0 };
  const scored: Scored[] = [];
  for (const claim of bundle.claims) {
    const claimStems = new Set(tokenize(claim.text).map(stem));
    let score = 0;
    for (const q of queryStems) {
      const variants = [q, ...(SYNONYMS[q] ?? [])];
      if (variants.some((v) => claimStems.has(v))) score += 1;
    }
    if (score > 0) scored.push({ claim, score });
  }
  scored.sort((a, b) => b.score - a.score || a.claim.id.localeCompare(b.claim.id));
  const best = scored[0]?.score ?? 0;
  return { scored, contentTokens: queryStems.length, coverage: best / queryStems.length };
}

/** Tool: find relevant approved claims. Returns bundle records only. */
export function searchClaims(bundle: Bundle, query: string, limit = MAX_SEARCH_RESULTS): Claim[] {
  const n = Math.max(0, Math.min(Math.floor(limit), MAX_SEARCH_RESULTS));
  return retrieve(bundle, query)
    .scored.slice(0, n)
    .map((s) => s.claim);
}

/** Tool: fetch one record. Never invents one. */
export function getClaim(bundle: Bundle, id: string): Claim | null {
  return bundle.claims.find((c) => c.id === id) ?? null;
}

/** Tool: hand the visitor to the contact form. A UI intent only: it cannot send anything. */
export function offerContact(): { uiAction: UiAction } {
  return { uiAction: "open_contact" };
}

/**
 * Question phrasing for the scripted A0 agent. These are not facts: each is offered only when
 * the bundle can answer it, so no suggestion is ever a dead end (REQ-TWIN-006).
 */
const THEME_QUESTIONS = [
  "What has Nastya done in documentation leadership?",
  "What taxonomy work has Nastya done?",
  "Has Nastya restructured a knowledge base?",
  "Does Nastya have experience with AI-assisted documentation?",
  "How does Nastya work with engineers and product teams?",
  "What experience does Nastya have with graph databases?",
  "How does Nastya make decisions?",
] as const;

export const ANSWERABLE_COVERAGE = 0.5;

export function isAnswerable(bundle: Bundle, question: string): boolean {
  const r = retrieve(bundle, question);
  return r.scored.length > 0 && r.coverage >= ANSWERABLE_COVERAGE;
}

/** Tool: two to three questions, each answerable from the bundle. `exclude` lists claim IDs to move away from. */
export function suggestQuestions(
  bundle: Bundle,
  opts: { exclude?: string[]; limit?: number } = {},
): string[] {
  const exclude = new Set(opts.exclude ?? []);
  const limit = Math.max(0, Math.min(opts.limit ?? 3, 6));
  const out: string[] = [];
  for (const q of THEME_QUESTIONS) {
    if (out.length >= limit) break;
    if (!isAnswerable(bundle, q)) continue;
    const top = retrieve(bundle, q).scored[0]!.claim.id;
    if (exclude.has(top)) continue;
    out.push(q);
  }
  return out;
}
