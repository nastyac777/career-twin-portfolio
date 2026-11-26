import type { ReactNode } from "react";
import Text from "./Text";

/** A statement set against the theme line. One look, used for evidence quotes and case outcomes. */
export default function Callout({ children }: { children: ReactNode }) {
  return (
    <blockquote className="callout">
      <Text>{children}</Text>
    </blockquote>
  );
}
