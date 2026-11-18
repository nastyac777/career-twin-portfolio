import type { ReactNode } from "react";

export type TagTone = "neutral" | "accent" | "berry" | "dashed";

/** Non-interactive label. Meaning always comes from its words, never from color alone. */
export default function Tag({ tone = "neutral", children }: { tone?: TagTone; children: ReactNode }) {
  return <span className={`tag tag--${tone}`}>{children}</span>;
}
