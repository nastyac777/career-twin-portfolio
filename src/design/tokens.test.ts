import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Design-system rules (owner, Nov 16): tokens first, then type, then components.
// "Do not create two of the same thing in different ways or with different looks."
// These tests make that rule mechanical: one source of color and type, no stray values.

const SRC = join(__dirname, "..");
const TOKENS = readFileSync(join(__dirname, "../styles/tokens.css"), "utf8");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}
const sourceFiles = files(SRC).filter(
  (f) => /\.(css|astro|tsx|ts)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f) && !f.endsWith("tokens.css"),
);

/** Value of a custom property in the :root block (first definition). */
function rootToken(name: string): string | undefined {
  const root = TOKENS.slice(0, TOKENS.indexOf('[data-theme="dark"]') > 0 ? TOKENS.indexOf('[data-theme="dark"]') : undefined);
  const m = root.match(new RegExp(`--${name}:\\s*([^;]+);`));
  return m?.[1]?.trim();
}

describe("token contract (the owner's palette, exact values)", () => {
  const palette: Record<string, string> = {
    paper: "#F1F2F4",
    "paper-dim": "#E9EAED",
    ink: "#1B2026",
    "ink-soft": "#5B6168",
    line: "#D6D8DC",
    indigo: "#3E5C76",
    ochre: "#A64868",
    "ochre-text": "#8C3B57",
    "dark-bg": "#161A20",
    "dark-card": "#1F242B",
    "dark-line": "#333944",
    "dark-muted": "#A9AFB8",
    "dark-faint": "#767D87",
    "paper-on-dark": "#F1F2F4",
    // The one extra color, used only for the two labels sitting directly on the dark section.
    "ochre-on-dark": "#D97A99",
  };
  it.each(Object.entries(palette))("--%s is %s", (name, hex) => {
    expect(rootToken(name)?.toUpperCase()).toBe(hex);
  });

  it("defines the three font tokens", () => {
    const norm = (s?: string) => s?.replace(/["']/g, "");
    expect(norm(rootToken("font-display"))).toBe("Fraunces, Georgia, serif");
    expect(norm(rootToken("font-body"))).toBe("Inter, -apple-system, BlinkMacSystemFont, sans-serif");
    expect(norm(rootToken("font-mono"))).toBe("IBM Plex Mono, SF Mono, monospace");
  });

  it("palette hex values are written only once (no second copy of a color)", () => {
    for (const [name, hex] of Object.entries(palette)) {
      const count = (TOKENS.match(new RegExp(`${hex}\\b`, "gi")) ?? []).length;
      // paper and paper-on-dark intentionally share a value
      const expected = hex === "#F1F2F4" ? 2 : 1;
      expect(count, `${name} ${hex}`).toBe(expected);
    }
  });

  it("the dark theme remaps semantic tokens only, never raw palette values", () => {
    const dark = TOKENS.slice(TOKENS.indexOf('[data-theme="dark"]'));
    expect(dark).toMatch(/--bg:/);
    expect(dark).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    for (const raw of Object.keys(palette)) {
      expect(dark, `dark theme must not redefine --${raw}`).not.toMatch(new RegExp(`--${raw}:`));
    }
  });
});

describe("one source of truth: no stray values outside tokens.css", () => {
  it("has no hard-coded colors (hex, rgb, hsl) in components, pages, or styles", () => {
    const offenders: string[] = [];
    for (const f of sourceFiles) {
      const text = readFileSync(f, "utf8");
      if (/(?<![\w&])#[0-9a-fA-F]{6}\b|(?<![\w&])#[0-9a-fA-F]{3}\b/.test(text)) offenders.push(relative(SRC, f) + " (hex)");
      if (/\b(rgb|rgba|hsl|hsla)\(/.test(text)) offenders.push(relative(SRC, f) + " (function)");
    }
    expect(offenders).toEqual([]);
  });

  it("sets font-family only through font tokens", () => {
    const offenders = sourceFiles.filter((f) => /font-family:(?!\s*var\(--font-)/.test(readFileSync(f, "utf8")));
    expect(offenders.map((f) => relative(SRC, f))).toEqual([]);
  });

  it("uses only custom properties that tokens.css defines", () => {
    const defined = new Set([...TOKENS.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    const missing = new Set<string>();
    for (const f of sourceFiles) {
      for (const m of readFileSync(f, "utf8").matchAll(/var\((--[a-z0-9-]+)/g)) {
        if (!defined.has(m[1]!)) missing.add(`${m[1]} in ${relative(SRC, f)}`);
      }
    }
    expect([...missing]).toEqual([]);
  });

  it("defines each primitive's look in exactly one stylesheet (.btn, .tag, .card, .eyebrow)", () => {
    const css = sourceFiles.filter((f) => f.endsWith(".css"));
    for (const cls of ["btn", "tag", "card", "eyebrow"]) {
      const defining = css.filter((f) => new RegExp(`^\\.${cls}(\\s|,|\\{|:|\\.|--)`, "m").test(readFileSync(f, "utf8")));
      expect(defining.map((f) => relative(SRC, f)), `.${cls}`).toHaveLength(1);
    }
  });

  it("does not keep the retired duplicates (.chip, .suggested__item, .badge, .notice)", () => {
    const retired = ["chip", "suggested__item", "badge", "notice"];
    const offenders: string[] = [];
    for (const f of sourceFiles) {
      const text = readFileSync(f, "utf8");
      for (const dead of retired) {
        const inCss = new RegExp(`\\.${dead}(?![\\w-])`).test(f.endsWith(".css") ? text : "");
        const inMarkup = new RegExp(`class(Name)?=["{][^"}]*(?<![\\w-])${dead}(?![\\w-])`).test(text);
        if (inCss || inMarkup) offenders.push(`${dead} in ${relative(SRC, f)}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
