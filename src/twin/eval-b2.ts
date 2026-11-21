/**
 * Checkpoint B2 conversational review of the three recorded benchmark answers.
 * These are judgments of that run. They do not call a model, and they do not add claims.
 */

export const B2_CRITERIA = [
  {
    id: "accuracy",
    name: "Factual accuracy",
    question: "Does every factual statement match an approved claim, with nothing added?",
  },
  {
    id: "relevance",
    name: "Claim relevance",
    question: "Are the cited claims the ones that answer this question, and are closer claims left unused?",
  },
  {
    id: "completeness",
    name: "Answer completeness",
    question: "Does the answer include the distinct role, scope, and method facts the supplied claims contain?",
  },
  {
    id: "communication",
    name: "Natural professional communication",
    question: "Does it read as a professional third-person summary, with owner-reported attribution?",
  },
  {
    id: "citation",
    name: "Evidence and citation correctness",
    question: "Do the citations exist, belong to the supplied claims, and match the kind of answer?",
  },
  {
    id: "uncertainty",
    name: "Appropriate uncertainty and refusal",
    question: "Does it answer only what the claims establish, and refuse or abstain without a citation when they do not?",
  },
] as const;

export type B2CriterionId = (typeof B2_CRITERIA)[number]["id"];
export type B2Rating = "meets" | "partial" | "misses";
export type OmissionCause = "retrieval" | "prompt" | "construction" | "length" | "coverage";

export interface B2Review {
  id: string;
  question: string;
  /** Claim IDs the benchmark prompt actually received, in retrieval order. */
  retrieved: string[];
  cited: string[];
  outputTokens: number;
  ratings: Record<B2CriterionId, B2Rating>;
  omissions: { fact: string; claimId: string | null; cause: OmissionCause }[];
}

export const B2_REVIEWS: B2Review[] = [
  {
    id: "B2-DS",
    question: "What design system work has Nastya done?",
    retrieved: ["CLM-016", "CLM-003", "CLM-007", "CLM-008", "CLM-005"],
    cited: ["CLM-007", "CLM-016", "CLM-005", "CLM-008"],
    outputTokens: 189,
    ratings: {
      accuracy: "meets",
      relevance: "partial",
      completeness: "partial",
      communication: "meets",
      citation: "meets",
      uncertainty: "meets",
    },
    omissions: [
      { fact: "Senior Systems Designer and Human-Centered Design Lead", claimId: "CLM-003", cause: "construction" },
      {
        fact: "layout grids, templates, interaction rules, quality-assurance criteria, themes, documentation, and engineering handoffs",
        claimId: "CLM-007",
        cause: "construction",
      },
      { fact: "the Seagen reporting problem the design system was meant to address", claimId: "CLM-004", cause: "retrieval" },
      { fact: "the environment of more than 1,000 reports", claimId: "CLM-006", cause: "retrieval" },
    ],
  },
  {
    id: "B2-AXYS",
    question: "Tell me about Nastya's work on AXYS.",
    retrieved: ["CLM-008", "CLM-009"],
    cited: ["CLM-008", "CLM-009"],
    outputTokens: 125,
    ratings: {
      accuracy: "meets",
      relevance: "meets",
      completeness: "partial",
      communication: "meets",
      citation: "meets",
      uncertainty: "meets",
    },
    omissions: [
      { fact: "joining early in development", claimId: "CLM-008", cause: "construction" },
      { fact: "more than 300 pages", claimId: "CLM-009", cause: "construction" },
      { fact: "card sorting and prototyping", claimId: "CLM-009", cause: "construction" },
      { fact: "analyst training at RedSail", claimId: "CLM-011", cause: "retrieval" },
    ],
  },
  {
    id: "B2-ELYS",
    question: "What is ElysHub?",
    /** Shortlist from the 12-claim benchmark. The current bundle also retrieves CLM-018 and CLM-019. */
    retrieved: ["CLM-013"],
    cited: ["CLM-013"],
    outputTokens: 57,
    ratings: {
      accuracy: "partial",
      relevance: "meets",
      completeness: "misses",
      communication: "partial",
      citation: "misses",
      uncertainty: "partial",
    },
    omissions: [
      { fact: "a bounded product identity and purpose", claimId: null, cause: "coverage" },
      { fact: "the approved work history as a normal answer", claimId: "CLM-013", cause: "prompt" },
    ],
  },
];

/** Instructions added after the benchmark. A mock can check that they are present. It cannot show that a live model will follow them. */
export const UNCERTAIN_PROMPT_RULES = [
  "Use kind answer when the supplied claims establish the requested fact, including when they establish only part of it.",
  "Answer only the supported part.",
  "When an answer uses more than one claim, include the role, scope, and methods those claims state, not only the first example.",
  "Use kind uncertain only when no supplied claim establishes the requested fact.",
  "An uncertain answer must use citations [] and must not name a claim ID.",
] as const;
