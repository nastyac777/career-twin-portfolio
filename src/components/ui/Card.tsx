import type { ReactNode } from "react";

export default function Card({
  accent = false,
  children,
  ...rest
}: {
  accent?: boolean;
  children: ReactNode;
  [key: string]: unknown;
}) {
  return (
    <div className={accent ? "card card--accent" : "card"} {...rest}>
      {children}
    </div>
  );
}
