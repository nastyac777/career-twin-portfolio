import type { Claim } from "../../twin/types";
import Panel from "../ui/Panel";
import Tag from "../ui/Tag";
import Text from "../ui/Text";
import { ConfidenceBadge, StatusBadge } from "./StatusBadge";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/** Shows the approved wording, evidence status, confidence, and the source or its absence (B1, B3). */
export default function EvidenceDrawer({
  claim,
  synthetic = false,
  onClose,
  inline = false,
}: {
  claim: Claim;
  synthetic?: boolean;
  onClose: () => void;
  inline?: boolean;
}) {
  return (
    <Panel title={`Evidence · ${claim.id}`} onClose={onClose} inline={inline}>
      <blockquote className="panel__quote">
        <Text variant="body">{claim.text}</Text>
      </blockquote>
      <div className="panel__row">
        <StatusBadge status={claim.evidence_status} />
        <ConfidenceBadge confidence={claim.confidence} />
        {synthetic && <Tag tone="dashed">Synthetic example</Tag>}
      </div>
      {claim.citation ? (
        <Text variant="body">
          <a href={claim.citation.url} target="_blank" rel="noopener noreferrer">
            Open public source ({hostOf(claim.citation.url)})
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </Text>
      ) : (
        <Text variant="body" muted>
          No public source is attached to this claim.
        </Text>
      )}
    </Panel>
  );
}
