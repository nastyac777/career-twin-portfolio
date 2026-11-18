export type EvidenceStatus = "verified" | "owner-reported";
export type Confidence = "high" | "medium" | "low";

export interface Claim {
  id: string;
  text: string;
  evidence_status: EvidenceStatus;
  confidence: Confidence;
  citation: { url: string } | null;
}

export interface Bundle {
  schema_version: 1;
  bundle_version: string;
  content_hash: string;
  source: "registry" | "fixture";
  claims: Claim[];
}

export type AnswerKind =
  | "answer" // approved career information, at least one citation
  | "info" // about the agent itself (identity, capabilities), no career claims
  | "uncertain" // nothing approved supports an answer
  | "clarify" // one short clarifying question
  | "out_of_scope" // compensation, personal, off-topic: calm redirect
  | "refusal" // manipulation or send attempts
  | "contact"; // hand-off to the contact form

export type UiAction = "open_contact";

export interface TwinAnswer {
  kind: AnswerKind;
  text: string; // plain text, third person about Nastya
  citations: string[]; // claim IDs, validated against the bundle
  followUps: string[]; // zero to three questions
  uiAction?: UiAction;
}

export interface Turn {
  role: "visitor" | "twin";
  text: string;
  answer?: TwinAnswer;
}

export interface Agent {
  respond(message: string, history: Turn[]): TwinAnswer;
}
