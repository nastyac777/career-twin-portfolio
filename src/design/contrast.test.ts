import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Accessibility of the palette itself (REQ-TWIN-010 spirit). WCAG 2.x contrast, normal text needs 4.5.
const TOKENS = readFileSync(join(__dirname, "../styles/tokens.css"), "utf8");
const hex = (name: string) => TOKENS.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))![1]!;

function lum(h: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const ratio = (fg: string, bg: string) => {
  const [a, b] = [lum(hex(fg)), lum(hex(bg))].sort((x, y) => y - x);
  return (a! + 0.05) / (b! + 0.05);
};

describe("text pairs meet 4.5:1", () => {
  it.each([
    ["ink", "paper"],
    ["ink", "paper-dim"],
    ["ink-soft", "paper"],
    ["ink-soft", "paper-dim"],
    ["indigo", "paper"],
    ["indigo", "paper-dim"],
    ["ochre-text", "paper"],
    ["ochre-text", "paper-dim"],
    ["paper", "ochre-text"], // button label on the berry action fill, and the hero headline on burgundy
    ["line", "ochre-text"], // muted hero text on the burgundy field
    ["paper-on-dark", "dark-bg"],
    ["paper-on-dark", "dark-card"],
    ["dark-muted", "dark-bg"],
    ["dark-muted", "dark-card"],
    ["ochre-on-dark", "dark-bg"],
    ["ochre-on-dark", "dark-card"],
  ])("%s on %s", (fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("documents why the dark berry is not used on the dark section", () => {
    expect(ratio("ochre-text", "dark-bg")).toBeLessThan(4.5);
  });
});
