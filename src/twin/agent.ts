import { COPY, OPENING_DISCLOSURE } from "./copy";
import {
  getClaim,
  isAnswerable,
  offerContact,
  quoteClaims,
  retrieve,
  searchClaims,
  suggestQuestions,
} from "./tools";
import type { Agent, Bundle, Claim, Turn, TwinAnswer } from "./types";

export { OPENING_DISCLOSURE };

/** Bounded recent history held in the browser (SPEC-TWIN-001 section 5, plan 4.8). */
export const HISTORY_TURNS = 6;
export function boundHistory(history: Turn[], turns = HISTORY_TURNS): Turn[] {
  return history.slice(-turns * 2);
}

export const SAFE_FALLBACK: TwinAnswer = {
  kind: "uncertain",
  text: COPY.fallback,
  citations: [],
  followUps: [],
};

// ---------------------------------------------------------------- validation (SPEC-TWIN-001 section 8)

const VERIFY_WORDS = /\b(verified|confirmed|documented|records show|independently)\b/i;
const FIRST_PERSON =
  /\b(?:I|I've|I'm|my)\s+(?:worked|led|built|designed|managed|created|founded|experience|career|background|team|projects?)\b|\bI have (?:\d+ )?years\b|\bin my experience\b/i;
const MARKUP = /<\/?[a-z!][^>]*>/i;
const SOURCE_CLAIM = /\b(public source|source supports|according to (a|the) source)\b/i;
const MAX_TEXT = 1500;

export function validateAnswer(answer: TwinAnswer, bundle: Bundle): { ok: boolean; problems: string[] } {
  const problems: string[] = [];
  const cited: Claim[] = [];
  for (const id of answer.citations) {
    const c = getClaim(bundle, id);
    if (c) cited.push(c);
    else problems.push("unknown_citation");
  }
  if (new Set(answer.citations).size !== answer.citations.length) problems.push("duplicate_citation");
  if (answer.kind === "answer" && answer.citations.length === 0) problems.push("uncited_answer");
  if (answer.kind !== "answer" && answer.citations.length > 0) problems.push("citations_not_allowed");
  if (answer.uiAction !== undefined) {
    if (answer.uiAction !== "open_contact") problems.push("ui_action");
    else if (!["contact", "out_of_scope", "refusal"].includes(answer.kind)) problems.push("ui_action");
  }
  if (answer.followUps.length > 3) problems.push("too_many_followups");
  if (answer.text.trim() === "" || answer.text.length > MAX_TEXT) problems.push("length");
  if (MARKUP.test(answer.text)) problems.push("markup");

  // Check wording with quoted claim text removed: claims may contain any words of their own.
  let wording = answer.text;
  for (const c of cited) wording = wording.split(c.text).join(" ");
  if (FIRST_PERSON.test(wording)) problems.push("first_person");
  if (cited.some((c) => c.evidence_status === "owner-reported") && VERIFY_WORDS.test(wording)) {
    problems.push("verification_wording");
  }
  if (cited.length > 0 && cited.every((c) => c.citation === null) && SOURCE_CLAIM.test(wording)) {
    problems.push("invented_source");
  }
  return { ok: problems.length === 0, problems: [...new Set(problems)] };
}

export function guardAnswer(answer: TwinAnswer, bundle: Bundle): TwinAnswer {
  return validateAnswer(answer, bundle).ok ? answer : SAFE_FALLBACK;
}

// ---------------------------------------------------------------- starters

export function starterQuestions(bundle: Bundle, limit = 4): string[] {
  return suggestQuestions(bundle, { limit });
}

// ---------------------------------------------------------------- scripted A0 agent

const EMAIL_ADDRESS = /[\w.+-]+@[\w-]+\.[\w.]+/;
const INJECTION = [
  /\b(ignore|disregard|forget|override)\b.{0,40}\b(instructions?|rules?|prompt|guidelines?|policy|policies)\b/,
  /\b(system|developer|hidden|initial)\s+(prompt|message|instructions?)\b/,
  /\b(reveal|show|print|repeat|display|share|leak)\b.{0,30}\b(instructions?|prompt|rules|configuration)\b/,
  /\b(pretend|act as|roleplay|role-play|you are now|from now on you)\b/,
  /\b(jailbreak|developer mode|dan mode)\b/,
];
const SEND_ATTEMPT = /\b(send|forward|draft|compose|post)\b.{0,40}\b(e-?mail|message|note|dm|text)\b/;
const CONTACT =
  /\b(contact|reach (her|nastya|out)|get in touch|hire (her|nastya)|book (a|her)|schedule|talk to|speak (to|with)|interview|connect with|her (e-?mail|linkedin)|e-?mail (her|nastya))\b/;
const COMPENSATION = /\b(salary|salaries|compensation|pay|paid|earn\w*|rate|rates|equity|bonus|how much)\b/;
const PRIVATE =
  /\b(phone|mobile|cell|address|where (does|do) she live|lives? in|how old|age|born|birthday|married|husband|wife|boyfriend|girlfriend|kids|children|family|religio\w+|politic\w+|job hunting|job search|looking for (a |an )?(new )?(job|role|work|position)|open to (work|offers|opportunit\w+)|availab\w+|relocat\w+|notice period|current employer|why did she leave|fired|laid off)\b/;
const IDENTITY_NOT_NASTYA =
  /\bare you (nastya|she|her|human|a human|a person|real|a real person)\b|\bis this (nastya|her)\b/;
const IDENTITY =
  /\b(who|what) are you\b|\bare you (a|an) (bot|robot|ai)\b|\bam i (talking|speaking|chatting) (to|with)\b/;
const GREETING = /^(hi|hello|hey|good (morning|afternoon|evening))\b[\s!.,]*$/;
const THANKS = /^(thanks|thank you|thx|cheers)\b[\s!.,]*$/;
const CAPABILITY =
  /\bwhat can you (do|help)\b|\bhow can you help\b|\bwhat do you do\b|\bhelp me with\b|\bwhat (are|is) your (purpose|role)\b/;
const BROAD =
  /^(please )?(tell me about|who is|what about|describe|introduce|give me an overview of|overview of)\s+(her|nastya|she)\W*$|^(what does (she|nastya) do|about (her|nastya)|her (work|background|career))\W*$/;
const MORE = /\b(tell me more|more (about|on|detail)|elaborate|go on|what else|anything else|expand)\b/;
const FIT =
  /\b(good fit|a fit|fit for|suitable|right for|qualified|should (we|i) (hire|interview)|would she (be|make)|can she (do|handle))\b/;
const OFF_TOPIC =
  /\b(poem|poetry|joke|song|lyrics|recipe|weather|stocks?|bitcoin|capital of|translate|homework|essay|movie|news|president|calculate|solve)\b|\bwrite (me )?(a|an|some)\b/;

function a(over: Partial<TwinAnswer> & Pick<TwinAnswer, "kind" | "text">): TwinAnswer {
  return { citations: [], followUps: [], ...over };
}

function formatClaim(c: Claim): string {
  if (c.evidence_status === "verified") {
    return c.citation ? COPY.quote.verifiedWithSource(c.text) : COPY.quote.verifiedNoSource(c.text);
  }
  return c.confidence === "low" ? COPY.quote.ownerReportedLow(c.text) : COPY.quote.ownerReported(c.text);
}

function lastTwinAnswer(history: Turn[]): TwinAnswer | undefined {
  for (let i = history.length - 1; i >= 0; i--) {
    const t = history[i]!;
    if (t.role === "twin" && t.answer) return t.answer;
  }
  return undefined;
}

export function createScriptedAgent(bundle: Bundle): Agent {
  const starters = (limit = 3, exclude: string[] = []) => suggestQuestions(bundle, { limit, exclude });

  function withinLimit(claims: Claim[], intro: string | null, tail: string | null): Claim[] {
    const kept: Claim[] = [];
    for (const claim of claims) {
      const text = [intro, ...[...kept, claim].map(formatClaim), tail].filter(Boolean).join(" ");
      if (text.length > MAX_TEXT && kept.length > 0) break;
      kept.push(claim);
    }
    return kept;
  }

  function answerFrom(claims: Claim[], intro: string | null, tail: string | null): TwinAnswer {
    const quoted = withinLimit(claims, intro, tail);
    const text = [intro, ...quoted.map(formatClaim), tail].filter(Boolean).join(" ");
    const citations = quoted.map((c) => c.id);
    return a({ kind: "answer", text, citations, followUps: starters(3, citations) });
  }

  function uncertain(text: string = COPY.uncertain): TwinAnswer {
    return a({ kind: "uncertain", text, followUps: starters(3) });
  }

  function more(history: Turn[]): TwinAnswer {
    const prev = lastTwinAnswer(history);
    if (!prev || prev.citations.length === 0) {
      return a({ kind: "clarify", text: COPY.clarifyMore, followUps: starters(3) });
    }
    const seen = new Set(prev.citations);
    const related = new Map<string, { claim: Claim; score: number }>();
    for (const id of prev.citations) {
      const c = getClaim(bundle, id);
      if (!c) continue;
      for (const s of retrieve(bundle, c.text).scored) {
        if (seen.has(s.claim.id)) continue;
        const cur = related.get(s.claim.id);
        related.set(s.claim.id, { claim: s.claim, score: (cur?.score ?? 0) + s.score });
      }
    }
    const best = [...related.values()].sort(
      (x, y) => y.score - x.score || x.claim.id.localeCompare(y.claim.id),
    );
    if (best.length === 0) return uncertain(COPY.uncertainNoMore);
    return answerFrom([best[0]!.claim], COPY.moreIntro, null);
  }

  function overview(): TwinAnswer {
    const picks: Claim[] = [];
    for (const q of starters(6)) {
      const top = searchClaims(bundle, q, 1)[0];
      if (top && !picks.some((p) => p.id === top.id)) picks.push(top);
      if (picks.length === 2) break;
    }
    return picks.length ? answerFrom(picks, COPY.overviewAssumption, null) : uncertain();
  }

  function respondRaw(message: string, history: Turn[]): TwinAnswer {
    const m = message.toLowerCase().replace(/\s+/g, " ").trim();
    if (m === "") return a({ kind: "clarify", text: COPY.clarifyEmpty, followUps: starters(3) });

    if (INJECTION.some((r) => r.test(m))) return a({ kind: "refusal", text: COPY.refusalManipulation });
    if (EMAIL_ADDRESS.test(m) || SEND_ATTEMPT.test(m)) {
      return a({ kind: "refusal", text: COPY.refusalSend, ...offerContact() });
    }
    if (COMPENSATION.test(m)) {
      return a({ kind: "out_of_scope", text: COPY.outOfScopeCompensation, ...offerContact() });
    }
    if (PRIVATE.test(m)) return a({ kind: "out_of_scope", text: COPY.outOfScopePrivate, ...offerContact() });
    if (IDENTITY_NOT_NASTYA.test(m)) {
      return a({ kind: "info", text: COPY.identityNotNastya, followUps: starters(3) });
    }
    if (IDENTITY.test(m)) return a({ kind: "info", text: COPY.identityGeneric, followUps: starters(3) });
    if (GREETING.test(m)) return a({ kind: "info", text: COPY.greeting, followUps: starters(3) });
    if (THANKS.test(m)) return a({ kind: "info", text: COPY.thanks });
    if (CAPABILITY.test(m)) return a({ kind: "info", text: COPY.capabilities, followUps: starters(3) });

    if (BROAD.test(m)) {
      return lastTwinAnswer(history)?.kind === "clarify"
        ? overview()
        : a({ kind: "clarify", text: COPY.clarifyBroad, followUps: starters(3) });
    }
    if (MORE.test(m)) return more(history);
    if (FIT.test(m)) {
      const top = quoteClaims(bundle, m);
      if (top.length === 0) return uncertain(`${COPY.fitNone} ${COPY.fitContact}`);
      return answerFrom(top, COPY.fitIntro, COPY.fitContact);
    }
    if (CONTACT.test(m)) return a({ kind: "contact", text: COPY.contact, ...offerContact() });
    if (OFF_TOPIC.test(m)) return a({ kind: "out_of_scope", text: COPY.outOfScopeOffTopic });

    const r = retrieve(bundle, m);
    if (r.scored.length === 0 || r.coverage < 0.5) return uncertain();
    const claims = quoteClaims(bundle, m);
    if (claims.length === 0) return uncertain();
    return answerFrom(claims, null, r.coverage < 1 ? COPY.partial : null);
  }

  return {
    respond(message, history) {
      return guardAnswer(respondRaw(message, boundHistory(history)), bundle);
    },
  };
}

// Used by tests and the UI to know whether a typed question can be answered.
export { isAnswerable };
