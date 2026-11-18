import type { Confidence, EvidenceStatus } from "../../twin/types";
import Tag from "../ui/Tag";

/**
 * Evidence status in plain words (bundle decision B1, REQ-PUB-018). The label carries the meaning,
 * so it never depends on color. `owner-reported` is never worded or styled as verified.
 */
export function StatusBadge({ status }: { status: EvidenceStatus }) {
  return status === "verified" ? (
    <Tag tone="accent">Verified</Tag>
  ) : (
    <Tag tone="berry">Nastya's own account</Tag>
  );
}

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  return <Tag>Confidence: {confidence}</Tag>;
}
