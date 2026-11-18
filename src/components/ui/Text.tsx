import type { ElementType, ReactNode } from "react";

export type TextVariant = "display" | "h2" | "h3" | "lead" | "body" | "small" | "label";

const DEFAULT_TAG: Record<TextVariant, ElementType> = {
  display: "h1",
  h2: "h2",
  h3: "h3",
  lead: "p",
  body: "p",
  small: "p",
  label: "span",
};

/** The one way to set text. The element can change (for document structure) but the look follows the variant. */
export default function Text({
  variant = "body",
  as,
  muted = false,
  className = "",
  children,
  ...rest
}: {
  variant?: TextVariant;
  as?: ElementType;
  muted?: boolean;
  className?: string;
  children?: ReactNode;
  [key: string]: unknown;
}) {
  const Tag = as ?? DEFAULT_TAG[variant];
  const cls = ["t", `t--${variant}`, muted ? "t--muted" : "", className].filter(Boolean).join(" ");
  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}
