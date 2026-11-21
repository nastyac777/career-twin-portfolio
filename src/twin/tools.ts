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

/**
 * Light stemmer. Plural, -ed, and -ing only. It does not chop words to five letters:
 * that made "informed" look like "information".
 */
function stem(token: string): string {
  let t = token;
  if (t.length > 4 && t.endsWith("ing")) t = t.slice(0, -3);
  else if (t.length > 4 && t.endsWith("ed")) t = t.slice(0, -2);
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) t = t.slice(0, -1);
  return t;
}

const SYNONYMS: Record<string, string[]> = {
  leadership: ["lead", "led"],
  lead: ["led", "leadership"],
  led: ["lead", "leadership"],
  writing: ["documentation", "document"],
  write: ["documentation", "document"],
  writer: ["writing", "documentation", "document"],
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
  scored: Scored[]; // best relevance first; id is only the final tie-break
  contentTokens: number;
  coverage: number; // matched query tokens / content tokens for the best claim, 0 to 1
}

/** A further claim is quoted only when it scores at least this fraction of the best claim. */
export const ANSWER_SCORE_RATIO = 0.65;
/** The scripted answer stops at three claims even when more are this close. */
export const MAX_ANSWER_CLAIMS = 3;
/** A later claim must add this many stems the earlier quotes do not already contain. */
export const ANSWER_MIN_NEW_STEMS = 4;
/** The model may see a wider shortlist than the scripted answer quotes. */
export const MODEL_SCORE_RATIO = 0.5;
const PHRASE_BONUS = 0.35;

function variants(stemmed: string): string[] {
  return [stemmed, ...(SYNONYMS[stemmed] ?? [])];
}

function idf(df: number, documents: number): number {
  return Math.log(1 + (documents - df + 0.5) / (df + 0.5));
}

/**
 * Deterministic relevance over the bundle. BM25 plus a bonus when the query's
 * own word pair appears in the claim. Not an embedding and not a model call.
 */
export function retrieve(bundle: Bundle, query: string): Retrieval {
  const queryStems = tokenize(query).map(stem);
  const unique = [...new Set(queryStems)];
  if (unique.length === 0) return { scored: [], contentTokens: 0, coverage: 0 };
  const docs = bundle.claims.map((claim) => ({ claim, stems: tokenize(claim.text).map(stem) }));
  const documents = docs.length;
  const average = docs.reduce((sum, doc) => sum + doc.stems.length, 0) / documents || 1;
  const df = new Map<string, number>();
  for (const doc of docs) {
    for (const token of new Set(doc.stems)) df.set(token, (df.get(token) ?? 0) + 1);
  }
  const k1 = 1.2;
  const b = 0.75;
  const scored: Scored[] = [];
  for (const doc of docs) {
    const tf = new Map<string, number>();
    for (const token of doc.stems) tf.set(token, (tf.get(token) ?? 0) + 1);
    let score = 0;
    let matched = 0;
    for (const q of unique) {
      const hit = variants(q).find((variant) => tf.has(variant));
      if (!hit) continue;
      matched += 1;
      const f = tf.get(hit)!;
      const weight = idf(df.get(hit) ?? 0, documents);
      const length = 1 - b + (b * doc.stems.length) / average;
      score += (weight * (f * (k1 + 1))) / (f + k1 * length);
    }
    const pairs = unique.slice(1).map((token, i) => [unique[i]!, token] as const);
    for (const [left, right] of pairs) {
      for (let i = 0; i < doc.stems.length - 1; i += 1) {
        if (variants(left).includes(doc.stems[i]!) && variants(right).includes(doc.stems[i + 1]!)) {
          score += PHRASE_BONUS;
        }
      }
    }
    if (matched > 0) scored.push({ claim: doc.claim, score });
  }
  scored.sort((a, b) => b.score - a.score || a.claim.id.localeCompare(b.claim.id));
  const best = scored[0];
  const bestMatched = best
    ? unique.filter((q) => variants(q).some((v) => tokenize(best.claim.text).map(stem).includes(v))).length
    : 0;
  return { scored, contentTokens: unique.length, coverage: bestMatched / unique.length };
}

/**
 * Claims the scripted answer may quote. The best claim is always included.
 * Each later claim must stay close to that score and add wording the earlier
 * quotes do not already contain. Weak matches are not added to fill the cap.
 */
export function quoteClaims(bundle: Bundle, query: string): Claim[] {
  const found = retrieve(bundle, query);
  const best = found.scored[0]?.score ?? 0;
  if (best <= 0) return [];
  const picked: { claim: Claim; stems: Set<string> }[] = [];
  for (const item of found.scored) {
    if (picked.length >= MAX_ANSWER_CLAIMS) break;
    if (item.score < best * ANSWER_SCORE_RATIO) break;
    const stems = new Set(tokenize(item.claim.text).map(stem));
    if (picked.length > 0) {
      let fresh = 0;
      for (const token of stems) {
        if (!picked.some((entry) => entry.stems.has(token))) fresh += 1;
      }
      if (fresh < ANSWER_MIN_NEW_STEMS) continue;
    }
    picked.push({ claim: item.claim, stems });
  }
  return picked.map((entry) => entry.claim);
}

/** Ranked claims close enough to the best match. `limit` caps how many are returned. */
export function selectClaims(bundle: Bundle, query: string, limit: number, ratio: number): Claim[] {
  const found = retrieve(bundle, query);
  const best = found.scored[0]?.score ?? 0;
  if (best <= 0) return [];
  const n = Math.max(0, Math.min(Math.floor(limit), MAX_SEARCH_RESULTS));
  return found.scored
    .filter((item) => item.score >= best * ratio)
    .slice(0, n)
    .map((item) => item.claim);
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
  // Answerable from both bundles. On the fixture it is an owner-reported claim, which the chat
  // tests use as the first starter. On the approved bundle it is the AXYS collaboration claim.
  "How does Nastya work with engineers and product teams?",
  // Fixture-only topics. The approved bundle cannot answer these, so the preview skips them.
  "What taxonomy work has Nastya done?",
  "Has Nastya restructured a knowledge base?",
  "What experience does Nastya have with graph databases?",
  // AI-assisted documentation is answerable from both. The questions after it match the approved
  // bundle only, so the fixture's first four starters stay the older specification topics.
  "Does Nastya have experience with AI-assisted documentation?",
  "What is Nastya's working philosophy?",
  "What did Nastya do at Seagen?",
  "What did Nastya do on the AXYS pharmacy platform?",
  "What is ElysHub?",
  "How does Nastya approach complex problems?",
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
