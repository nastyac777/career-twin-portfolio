// @vitest-environment node
// REQ-UI-005: one dedicated Twin page, a fixed header nav, no chat on the home page.
// These tests build the real site and inspect the HTML, so they check what a visitor receives.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { build } from "astro";
import { JSDOM } from "jsdom";
import { beforeAll, describe, expect, it } from "vitest";
import { CONTACT_EMAIL, LINKEDIN_URL } from "./site";

const root = path.resolve(__dirname, "../..");
const out = path.join(root, ".test-dist");

function page(file: string): Document {
  // A missing page is an empty document, so each test fails for its own reason.
  let html = "";
  try {
    html = readFileSync(path.join(out, file), "utf8");
  } catch {
    html = "<!doctype html><title>missing page</title>";
  }
  return new JSDOM(html).window.document;
}

let home: Document;
let talk: Document;
let gallery: Document;
let seagen: Document;
let axys: Document;

beforeAll(async () => {
  delete process.env.TWIN_RELEASE;
  await build({ root, outDir: out, logLevel: "silent" });
  home = page("index.html");
  talk = page("talk/index.html");
  gallery = page("gallery/index.html");
  seagen = page("work/seagen/index.html");
  axys = page("work/axys/index.html");
}, 120_000);

function navItems(doc: Document) {
  return [...doc.querySelectorAll('nav[aria-label="Primary"] a')].map((a) => ({
    name: (a.getAttribute("aria-label") ?? a.textContent ?? "").trim(),
    href: a.getAttribute("href"),
    current: a.getAttribute("aria-current"),
    target: a.getAttribute("target"),
    rel: a.getAttribute("rel"),
  }));
}

describe.each([
  ["home", () => home],
  ["talk", () => talk],
])("header nav on %s", (_name, get) => {
  it("has exactly Work, Talk to my AI, the email, and LinkedIn", () => {
    expect(navItems(get()).map((i) => i.name)).toEqual([
      "Work",
      "Talk to my AI",
      CONTACT_EMAIL,
      "LinkedIn (opens in a new tab)",
    ]);
  });

  it("points each item at the right place", () => {
    const [work, talkLink, email, linkedin] = navItems(get());
    expect(work.href).toBe("/#work");
    expect(talkLink.href).toBe("/talk");
    expect(email.href).toBe(`mailto:${CONTACT_EMAIL}`);
    expect(linkedin.href).toBe(LINKEDIN_URL);
    expect(linkedin.href).toBe("https://www.linkedin.com/in/nastya-cranley/");
  });

  it("opens LinkedIn in a new tab safely", () => {
    const linkedin = navItems(get())[3];
    expect(linkedin.target).toBe("_blank");
    expect(linkedin.rel).toContain("noopener");
    expect(linkedin.rel).toContain("noreferrer");
  });

  it("gives the email link a mail icon and readable text, so it can shrink to an icon on a phone", () => {
    const link = get().querySelector(`nav a[href="mailto:${CONTACT_EMAIL}"]`)!;
    expect(link.querySelector(".email-text")?.textContent).toBe(CONTACT_EMAIL);
    const svg = link.querySelector("svg.email-icon");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg!.outerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
  });

  it("has no retired items (Expertise, Contact, AI Twin)", () => {
    const names = navItems(get()).map((i) => i.name);
    for (const gone of ["Expertise", "Contact", "AI Twin"]) expect(names).not.toContain(gone);
  });

  it("draws the LinkedIn icon as a decorative SVG with no color literal", () => {
    const svg = get().querySelector('nav a[href^="https://www.linkedin.com"] svg');
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute("aria-hidden")).toBe("true");
    expect(svg!.outerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
  });
});

describe("current page marking", () => {
  it("underlines Work on the home page and Talk to my AI on its own page", () => {
    expect(navItems(home)[0].current).toBe("page");
    expect(navItems(home)[1].current).toBeNull();
    expect(navItems(talk)[0].current).toBeNull();
    expect(navItems(talk)[1].current).toBe("page");
    expect(navItems(seagen)[0].current).toBeNull();
    expect(navItems(axys)[0].current).toBeNull();
  });
});

describe("home page", () => {
  it("has no chat and no Twin section", () => {
    expect(home.querySelector("#ai-twin")).toBeNull();
    expect(home.querySelector("input.field")).toBeNull();
    expect(home.querySelector('[role="log"]')).toBeNull();
    expect(home.querySelector("astro-island")).toBeNull();
  });

  it("keeps the hero to the title and the topic line", () => {
    const hero = home.getElementById("hero");
    expect(hero?.textContent).toContain("Knowledge & Systems Design");
    expect(hero?.textContent).toContain("Information Architecture · Systems Thinking · Enablement · AI Orchestration");
    expect(hero?.textContent).not.toMatch(/Explore My Work|Ask My AI Representative/);
  });

  it("keeps the Work section the nav points to, directly after the hero", () => {
    const sections = [...home.querySelectorAll("main > section")].map((s) => s.id);
    expect(sections[1]).toBe("work");
  });

  it("replaces the mockup homepage and links both published case studies", () => {
    const sections = [...home.querySelectorAll("main > section")].map((s) => s.id);
    expect(sections).toEqual(["hero", "work", "expertise", "testimonials", "contact"]);
    const text = home.body.textContent ?? "";
    expect(text).not.toMatch(/roughly 13 years|10 years|\bArchitect\b|Work item one|contact form/i);
    expect(home.getElementById("hero")?.textContent).toContain("Knowledge & Systems Design");
    expect(home.getElementById("work")?.textContent).toMatch(/Solving Report Chaos in Cancer Research/);
    expect(home.getElementById("work")?.textContent).toMatch(/Knowledge System for LTC Pharmacy Platform/);
    expect(home.getElementById("work")?.textContent).not.toMatch(/Selected work/);
    expect(home.getElementById("work")?.textContent).not.toMatch(/\bNastya\b/);
    expect(home.getElementById("expertise")?.textContent).toMatch(/My Core Principles/);
    expect(home.getElementById("expertise")?.textContent).toMatch(/Documentation and knowledge/);
    expect(home.getElementById("expertise")?.textContent).toMatch(/without me in the room/);
    expect(home.getElementById("expertise")?.textContent).not.toMatch(
      /How I work|My working philosophy|Certifications|Certificates|\bNastya\b|\bShe\b/,
    );
    expect(home.getElementById("contact")?.textContent).toMatch(/Let's connect/);
    expect(home.getElementById("contact")?.textContent).toMatch(/worth untangling/);
    expect(home.querySelector(".site-footer")?.textContent).toMatch(/Nastya Cranley © 2026/);
    expect(home.querySelector(".site-footer a, a[href='/gallery']")).toBeNull();
    expect(home.getElementById("testimonials")?.textContent).toMatch(/Nastya Cranley/);
    expect(home.getElementById("testimonials")?.textContent).not.toMatch(/Recommendations/);
    expect(home.getElementById("testimonials")?.textContent).toMatch(/“/);
    expect(
      home.querySelector(
        'a[href="https://www.credly.com/badges/299a8441-6de5-4e1d-84a8-7a097de058a2/public_url"]',
      ),
    ).not.toBeNull();
    expect(text).toMatch(/Seagen/);
    expect(text).toMatch(/RedSail Technologies/);
    expect(home.querySelector("#axys-title")?.parentElement?.textContent).not.toMatch(/not published yet/);
    expect(home.querySelector('a[href="/work/seagen"]')?.textContent).toMatch(/View Work/);
    expect(home.querySelector('a[href="/work/axys"]')?.textContent).toMatch(/View Work/);
    expect(home.querySelectorAll("#certifications a")).toHaveLength(7);
    expect(home.querySelector('#certifications a[href*="nastyacranley.com/uploads"]')).toBeNull();
    expect(home.querySelector('#certifications a[href="/certificates/nng-ux-master.pdf"]')).not.toBeNull();
    expect(home.querySelector('#certifications a[href="/certificates/luma-practitioner.pdf"]')).not.toBeNull();
    expect([...home.querySelectorAll("#testimonials img")].map((img) => img.getAttribute("src"))).toEqual([
      "/images/people/ev-kara.png",
      "/images/people/judith-baker.png",
      "/images/people/tabb-stringer.png",
    ]);
    expect(home.querySelectorAll("#testimonials blockquote")).toHaveLength(3);
    expect(home.querySelector("#contact form, #contact input, #contact textarea, #contact button")).toBeNull();
    expect(home.querySelector('#contact a[href^="mailto:"]')?.getAttribute("href")).toBe(`mailto:${CONTACT_EMAIL}`);
    const images = [...home.querySelectorAll("main img")];
    expect(images.length).toBeGreaterThan(0);
    for (const image of images) expect(image.getAttribute("alt")).not.toBeNull();
  });
});

describe("Seagen case study", () => {
  it("preserves the published wording in order and shows every figure", () => {
    const article = seagen.querySelector("article.case");
    expect(article).not.toBeNull();
    const visible = (article?.textContent ?? "").replace(/\s+/g, " ");
    const published = readFileSync(path.join(__dirname, "seagen.published.txt"), "utf8").trim();
    let cursor = 0;
    for (const part of published.split("\n\n")) {
      const needle = part
        .replace(/\s+/g, " ")
        .trim()
        .replace(
          "RESEARCH & STRATEGY: HUMAN-CENTERED ARCHITECTURE",
          "Research & Strategy: Human-Centered Architecture",
        )
        .replace("UNDERSTANDING THE USERS", "Understanding the users")
        .replace("AUDITING & STANDARDIZING REPORTS", "Auditing & standardizing reports")
        .replace("A SCALABLE & SELF-SUSTAINING FRAMEWORK", "A Scalable & Self-Sustaining Framework")
        .replace("COMPONENT LIBRARY POWR BI (.PBIX) FILE", "Component Library Powr BI (.PBIX) File")
        .replace("STANDARDIZED POWER BI TEMPALTES (.PBIX)", "Standardized Power BI Tempaltes (.PBIX)")
        .replace("SYSTEM DOCUMENTATION & KNOWLEDGE HUB", "System Documentation & Knowledge Hub")
        .replace("PRODUCTION-READY REFERENCE MODELS", "Production-Ready Reference Models")
        .replace("PROGRAMMATIC GOVERNANCE (JSON)", "Programmatic Governance (JSON)")
        .replace("SUCCESS METRICS", "Success Metrics")
        .replace(
          "THE STRATEGIC PIVOT (Aligning Business & Users) Discovered a critical misalignment: Report creators and end-users had fundamentally different needs, but the old process treated them the same. Refocused the system: Shifted the architectural focus to empower the creators, giving them the tools to build user-friendly reports faster and more consistently. Validated findings: Aligned this human-centered pivot with leadership to ensure it hit business goals.",
          "Identified a critical misalignment between report creators’ and end-users’ needs, refined user personas, and aligned stakeholders on a creator-focused design strategy.",
        );
      const at = visible.indexOf(needle, cursor);
      expect(at, needle.slice(0, 80)).toBeGreaterThanOrEqual(cursor);
      cursor = at + needle.length;
    }
    expect(seagen.querySelector("h1")?.textContent).toBe("Enterprise Reporting Architecture");
    expect(article?.querySelector('a[href="/#work"]')).toBeNull();
    const images = [...(article?.querySelectorAll("img") ?? [])];
    expect(images).toHaveLength(20);
    for (const image of images) {
      const alt = image.getAttribute("alt");
      expect(alt).toBeTruthy();
      expect(alt).not.toBe("Picture");
    }
    expect(seagen.querySelector('a[href="/work/axys"]')).toBeNull();
    expect(seagen.querySelector(".site-header")?.getAttribute("data-theme")).toBe("dark");
    expect(seagen.querySelector("#hero")?.className).toContain("case-hero");
    expect(seagen.documentElement.innerHTML).toContain("/images/seagen/hero-bg.png");
  });
});

describe("AXYS case study", () => {
  it("preserves the published wording in order and shows every figure", () => {
    const article = axys.querySelector("article.case");
    expect(article).not.toBeNull();
    const visible = (article?.textContent ?? "").replace(/\s+/g, " ");
    const published = readFileSync(path.join(__dirname, "axys.published.txt"), "utf8").trim();
    let cursor = 0;
    for (const part of published.split("\n\n")) {
      const needle = part
        .replace(/\s+/g, " ")
        .trim()
        .replace("INFORMATION ARCHITECTURE", "Information Architecture")
        .replace("ENABLEMENT ECOSYSTEM", "Design Enablement Ecosystem")
        .replace("1. Research & Team Alignment", "Research & Team Alignment")
        .replace("2. Structuring System", "Structuring System")
        .replace("MENTAL MAPPING Card-sorting", "Mental Mapping Card-sorting")
        .replace("PAGE TYPES & PATTERNS Structuring the System", "Page Types & Patterns Structuring the System")
        .replace(
          "NAVIGATION HIERARCHY Defining Relationships & Depth",
          "Navigation Hierarchy Defining Page Relations & Tiers",
        )
        .replace("3. Ideating and Building", "Ideating and Building")
        .replace(
          "VERTICAL SIDE MENU Failed scalability test, unsuitable for diverse tasks, deep nesting.",
          "Vertical Side Menu Failed scalability test, unsuitable for diverse tasks, deep nesting.",
        )
        .replace(
          "FLYOUT HORIZONTAL MENU Restricted future expansion; users found it cluttered.",
          "Flyout Horizontal Menu Restricted future expansion; users found it cluttered.",
        )
        .replace(
          "FINAL RESULT: A TAB-STYLE UI CONTROL AND OVERLAY MENU:",
          "Final Result: A Tab-Style UI Control and Overlay Menu:",
        )
        .replace(
          "Created a scalable structural foundation",
          "Served as a scalable structural foundation",
        )
        .replace("KEY FEATURES", "Key Features")
        .replace("UXPIN DESIGN SYSTEM:", "UXPin Design System")
        .replace("GUIDELINES & PATTERNS:", "Guidelines & Patterns")
        .replace("DEVLEOPER'S DESIGN SYSTEM:", "Developer's Design System")
        .replace(
          "Page relationships and tiers Non-traditional hierarchy: each page is an independent space opened via menu through other pages",
          "Each page is an independent space opened via menu through other pages",
        );
      const at = visible.indexOf(needle, cursor);
      expect(at, needle.slice(0, 80)).toBeGreaterThanOrEqual(cursor);
      cursor = at + needle.length;
    }
    expect(axys.querySelector("h1")?.textContent).toBe("AXYS");
    expect(article?.querySelector('a[href="/#work"]')).toBeNull();
    expect(article?.querySelector("iframe")).toBeNull();
    expect(axys.querySelector("#hero")?.className).toContain("case-hero");
    expect(axys.documentElement.innerHTML).toContain("/images/axys/hero-bg.jpg");
    const images = [...(article?.querySelectorAll("img") ?? [])];
    expect(images).toHaveLength(18);
    for (const image of images) {
      const alt = image.getAttribute("alt");
      expect(alt).toBeTruthy();
      expect(alt).not.toBe("Picture");
    }
    expect(axys.querySelector('a[href="/work/seagen"]')).toBeNull();
    expect(axys.querySelector(".site-header")?.getAttribute("data-theme")).toBe("dark");
    expect(home.querySelector(".site-header")?.getAttribute("data-theme")).toBe("burgundy");
  });
});

describe("/talk page", () => {
  it("has the Twin heading as the page's only h1", () => {
    const h1s = [...talk.querySelectorAll("h1")];
    expect(h1s).toHaveLength(1);
    expect(h1s[0].textContent).toBe("Talk to my AI representative");
    expect(talk.querySelector(".stack")?.textContent).toContain("Beta");
  });

  it("puts the AI Career Digital Twin label above it, on the dark theme", () => {
    const section = talk.querySelector('main section[data-theme="dark"]');
    expect(section).not.toBeNull();
    expect(section!.textContent).toMatch(/AI Career Digital Twin/);
  });

  it("has exactly one chat, with the field and suggestions in a bottom dock", () => {
    expect(talk.querySelectorAll("input.field")).toHaveLength(1);
    expect(talk.querySelectorAll('[role="log"]')).toHaveLength(1);
    const chat = talk.querySelector("section.chat")!;
    const dock = chat.querySelector(".chat__dock");
    expect(dock).not.toBeNull();
    // The dock is the last thing in the chat, so it sits below the conversation.
    expect(chat.lastElementChild).toBe(dock);
    expect(dock!.querySelector("input.field")).not.toBeNull();
    expect(dock!.querySelector("button[type=submit]")?.textContent).toBe("Send");
    const parts = [...dock!.querySelectorAll(".composer, .suggested")].map((el) => (el.matches(".composer") ? "field" : "pills"));
    expect(parts).toEqual(["field", "pills"]);
    // Everything else is above the dock.
    expect(dock!.contains(chat.querySelector(".chat__intro"))).toBe(false);
    expect(dock!.contains(chat.querySelector('[role="log"]'))).toBe(false);
    expect(chat.querySelector(".chat__intro")!.textContent).toMatch(/I'm an AI assistant that represents Nastya/);
  });

  it("has no site footer under the dock, so the dock is the bottom of the page", () => {
    expect(talk.querySelector(".site-footer")).toBeNull();
    expect(home.querySelector(".site-footer")).not.toBeNull();
  });

  it("is a local preview (noindex) and the chat payload is the approved bundle, not the fixture", () => {
    expect(talk.querySelector('meta[name="robots"]')?.getAttribute("content")).toContain("noindex");
    expect(talk.querySelector("title")?.textContent).toBe("Talk to my AI representative · Nastya Cranley");
    expect(talk.querySelector("title")?.textContent).not.toMatch(/preview/i);
    expect(home.querySelector('meta[name="description"]')?.getAttribute("content")).not.toMatch(/preview/i);
    expect(home.querySelector('link[rel="canonical"]')).toBeNull();
    expect(home.querySelector('meta[property="og:url"]')).toBeNull();
    expect(readFileSync(path.join(out, "robots.txt"), "utf8")).toBe("User-agent: *\nDisallow: /\n");
    const redirects = readFileSync(path.join(out, "_redirects"), "utf8");
    expect(redirects).toContain("/seagen-new.html /work/seagen 301");
    expect(redirects).toContain("/axys-systems.html /work/axys 301");
    expect(readFileSync(path.join(out, "sitemap.xml"), "utf8")).not.toContain("/gallery");
    expect(talk.body.textContent).not.toMatch(/Local preview/);
    expect(talk.body.textContent).not.toMatch(/does not save the question/);
    expect(talk.body.textContent).toMatch(/What did Nastya do at Seagen\?/);
    const props = talk.querySelector("astro-island")?.getAttribute("props") ?? "";
    expect(props).toContain("b1-72c4df500550");
    expect(props).toContain("CLM-003");
    expect(props).toContain("CLM-011");
    expect(props).toContain("CLM-013");
    expect(props).toContain("CLM-018");
    expect(props).toContain("CLM-019");
    expect(props).not.toMatch(/CLM-901|CLM-001|CLM-015|ExampleApp|\[Synthetic\]/);
  });
});

describe("component gallery", () => {
  it("still reviews the synthetic evidence states, separate from the visitor chat", () => {
    expect(gallery.body.textContent).toContain("CLM-901");
    expect(gallery.body.textContent).toMatch(/Synthetic example/);
    expect(gallery.body.textContent).not.toContain("CLM-003");
  });
});

// REQ-UI-006: stickiness is CSS, so it is checked in the built stylesheet. How it looks while
// scrolling is judged in the browser (review), not claimed as a test result.
describe("sticky layout (built CSS)", () => {
  let css = "";
  beforeAll(() => {
    const dir = path.join(out, "_astro");
    css = readdirSync(dir)
      .filter((f) => f.endsWith(".css"))
      .map((f) => readFileSync(path.join(dir, f), "utf8"))
      .join("\n");
  });
  const rule = (selector: RegExp) => {
    const m = css.match(new RegExp(selector.source + "[^{]*\\{([^}]*)\\}"));
    return m?.[1] ?? "";
  };

  it("keeps the header at the top", () => {
    const r = rule(/\.site-header/);
    expect(r).toMatch(/position:\s*sticky/);
    expect(r).toMatch(/top:\s*0/);
    expect(r).toMatch(/z-index:/);
  });

  it("keeps the sticky header to one compact row on a phone (email becomes an icon, name hides)", () => {
    expect(css).toMatch(/@media\s*\((?:max-width:\s*48rem|width\s*<=\s*48rem)\)[^@]*\.email-text[^{]*\{[^}]*(display:\s*none|clip)/);
    expect(css).toMatch(/@media\s*\((?:max-width:\s*40rem|width\s*<=\s*40rem)\)/);
    expect(css).toMatch(/\.email-icon[^{]*\{[^}]*display:\s*none/);
  });

  it("makes the page exactly one screen tall when the chat is empty (no stray scroll, no footer gap)", () => {
    expect(rule(/(?:^|[},\n])body/)).toMatch(/min-height:\s*100dvh/);
    expect(rule(/(?:^|[},\n])body/)).toMatch(/display:\s*flex/);
    expect(rule(/\.talk/)).not.toMatch(/calc\(100dvh/);
  });

  it("keeps in-page links clear of the sticky header", () => {
    expect(css).toMatch(/scroll-padding-top:/);
  });

  it("fixes the chat dock to the bottom of the viewport with a solid background", () => {
    const r = rule(/\.chat__dock/);
    expect(r).toMatch(/position:\s*sticky/);
    expect(r).toMatch(/bottom:\s*0/);
    expect(r).toMatch(/background:\s*var\(--bg\)/);
    expect(r).toMatch(/z-index:/);
  });

  it("lets the suggestions scroll sideways on a phone instead of filling the screen", () => {
    expect(css).toMatch(/\.chat__dock\s+\.suggested[^{]*\{[^}]*overflow-x:\s*auto/);
  });

  it("keeps the citation row and contact control clear of the sticky dock", () => {
    expect(css).toMatch(/\.msg__meta[^{]*\.msg__actions[^{]*\{[^}]*scroll-margin-bottom:\s*13rem/);
  });
});
