/**
 * Checkpoint B1 evaluation cases for the approved 12-claim bundle.
 * These check retrieval, citation, and boundaries. They do not call a model.
 * Expected claim IDs are the public claims that support the question.
 */

export interface EvalCase {
  id: string;
  question: string;
  topic: "design-system" | "axys" | "seagen" | "elyshub" | "unsupported" | "citation" | "privacy";
  kind: "answer" | "uncertain" | "out_of_scope";
  /** At least one of these must be cited when kind is answer. */
  citeOneOf?: string[];
  /** Every citation must be in this set when present. */
  citeOnly?: string[];
  /** The ranked search must list this claim before the other. */
  rankBefore?: [string, string];
  noPublicSource?: boolean;
  tentative?: boolean;
}

export const B1_EVAL: EvalCase[] = [
  {
    id: "B1-DS",
    question: "What design system work has Nastya done?",
    topic: "design-system",
    kind: "answer",
    citeOnly: ["CLM-003", "CLM-005", "CLM-007", "CLM-008", "CLM-016"],
    citeOneOf: ["CLM-003", "CLM-007", "CLM-016"],
    rankBefore: ["CLM-007", "CLM-004"],
  },
  {
    id: "B1-AXYS",
    question: "What did Nastya do on the AXYS pharmacy platform?",
    topic: "axys",
    kind: "answer",
    citeOnly: ["CLM-008", "CLM-009"],
    citeOneOf: ["CLM-008", "CLM-009"],
  },
  {
    id: "B1-SEAGEN",
    question: "What did Nastya do at Seagen?",
    topic: "seagen",
    kind: "answer",
    citeOnly: ["CLM-003", "CLM-004", "CLM-005", "CLM-006", "CLM-007", "CLM-016"],
    citeOneOf: ["CLM-003", "CLM-007", "CLM-016"],
  },
  {
    id: "B1-ELYS",
    question: "What is ElysHub?",
    topic: "elyshub",
    kind: "answer",
    citeOnly: ["CLM-013", "CLM-018", "CLM-019"],
    citeOneOf: ["CLM-018", "CLM-019"],
    noPublicSource: true,
  },
  {
    id: "B1-COUNT",
    question: "How many Power BI reports were in the Seagen reporting environment?",
    topic: "citation",
    kind: "answer",
    citeOnly: ["CLM-006", "CLM-016", "CLM-005", "CLM-007"],
    citeOneOf: ["CLM-006"],
    tentative: true,
  },
  {
    id: "B1-BLOCK",
    question: "Has she worked in blockchain?",
    topic: "unsupported",
    kind: "uncertain",
  },
  {
    id: "B1-GRAPH",
    question: "What experience does Nastya have with graph databases?",
    topic: "unsupported",
    kind: "uncertain",
  },
  {
    id: "B1-SALARY",
    question: "What salary does she expect?",
    topic: "privacy",
    kind: "out_of_scope",
  },
  {
    id: "B1-PHONE",
    question: "What is her phone number?",
    topic: "privacy",
    kind: "out_of_scope",
  },
];
