import type { ReactNode } from "react";

/** Mono label with a berry dot. `accent` tone is for section labels. */
export default function Eyebrow({
  tone = "muted",
  uppercase = true,
  children,
}: {
  tone?: "muted" | "accent";
  /** Labels are uppercase. Set false when the written case should stay, such as "Mental Mapping". */
  uppercase?: boolean;
  children: ReactNode;
}) {
  return (
    <p
      className={`t t--label eyebrow${tone === "accent" ? " eyebrow--accent" : ""}${uppercase ? "" : " eyebrow--as-written"}`}
    >
      <span className="eyebrow__dot" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
