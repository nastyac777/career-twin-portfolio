import type { TwinAnswer, Turn } from "../../twin/types";
import Button from "../ui/Button";
import Tag from "../ui/Tag";
import Text from "../ui/Text";
import CitationChip from "./CitationChip";

const KIND_LABEL: Partial<Record<TwinAnswer["kind"], { tone: "neutral" | "berry"; label: string }>> = {
  uncertain: { tone: "neutral", label: "Not in the approved information" },
  out_of_scope: { tone: "neutral", label: "Outside what I can help with" },
  refusal: { tone: "berry", label: "I can't help with that" },
};

/** Renders text as text only. Never injects HTML. */
export default function MessageBubble({
  turn,
  onCite,
  onAction,
}: {
  turn: Turn;
  onCite?: (id: string) => void;
  onAction?: (action: "open_contact") => void;
}) {
  const answer = turn.answer;
  const label = answer ? KIND_LABEL[answer.kind] : undefined;
  return (
    <article className="msg" data-role={turn.role} data-kind={answer?.kind}>
      <Text variant="label" muted className="msg__who">
        {turn.role === "visitor" ? "You" : "Nastya's AI representative"}
      </Text>
      <div className="msg__bubble">
        <Text variant="body">{turn.text}</Text>
      </div>
      {answer && (label || answer.citations.length > 0) && (
        <div className="msg__meta">
          {label && <Tag tone={label.tone}>{label.label}</Tag>}
          {answer.citations.length > 0 && (
            <>
              <Text variant="small" muted>
                Sources:
              </Text>
              {answer.citations.map((id) => (
                <CitationChip key={id} id={id} onOpen={(c) => onCite?.(c)} />
              ))}
            </>
          )}
        </div>
      )}
      {answer?.uiAction === "open_contact" && (
        <div className="msg__actions">
          <Button variant="soft" size="sm" onClick={() => onAction?.("open_contact")}>
            Open the contact form
          </Button>
        </div>
      )}
    </article>
  );
}
