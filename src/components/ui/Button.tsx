import type { ComponentPropsWithRef } from "react";

export type ButtonVariant = "primary" | "secondary" | "soft" | "ghost";

type Common = { variant?: ButtonVariant; size?: "md" | "sm" };
type AsButton = Common & ComponentPropsWithRef<"button"> & { href?: undefined };
type AsLink = Common & ComponentPropsWithRef<"a"> & { href: string };
export type ButtonProps = AsButton | AsLink;

/** The one button look. With `href` it renders a link that looks identical. */
export default function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", className = "", ...rest } = props;
  const cls = ["btn", `btn--${variant}`, size === "sm" ? "btn--sm" : "", className].filter(Boolean).join(" ");
  if ("href" in rest && rest.href !== undefined) {
    return <a className={cls} {...(rest as ComponentPropsWithRef<"a">)} />;
  }
  const { type = "button", ...btn } = rest as ComponentPropsWithRef<"button">;
  return <button type={type} className={cls} {...btn} />;
}
