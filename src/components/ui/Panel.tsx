import { useEffect, useId, useRef, type ReactNode } from "react";
import Button from "./Button";
import Text from "./Text";

export interface PanelProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Static, non-interactive placement for the component gallery. */
  inline?: boolean;
}

/**
 * Non-modal side panel (bottom sheet on small screens). Focus moves to Close on open, Escape
 * closes, and focus returns to whatever opened it. The conversation behind it is untouched.
 */
export default function Panel({ title, onClose, children, inline = false }: PanelProps) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (inline) return;
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [inline]);

  return (
    <div
      role={inline ? "group" : "dialog"}
      aria-modal={inline ? undefined : "false"}
      aria-labelledby={titleId}
      className={inline ? "panel panel--inline" : "panel"}
    >
      <div className="panel__header">
        <Text variant="h3" as="h2" id={titleId}>
          {title}
        </Text>
        <Button ref={closeRef} variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
      <div className="panel__body">{children}</div>
    </div>
  );
}
