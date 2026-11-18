import type { ReactNode } from "react";

/** Mono label with a berry dot. `accent` tone is for section labels. */
export default function Eyebrow({
  tone = "muted",
  children,
}: {
  tone?: "muted" | "accent";
  children: ReactNode;
}) {
  return (
    <p className={`t t--label eyebrow${tone === "accent" ? " eyebrow--accent" : ""}`}>
      <span className="eyebrow__dot" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
