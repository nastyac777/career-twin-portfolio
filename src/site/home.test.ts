import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LINKEDIN_URL } from "./site";
import {
  principles,
  certifications,
  contactLead,
  editorialReview,
  hero,
  testimonials,
  work,
} from "./home";

const FORBIDDEN = [
  /roughly 13 years/i,
  /\b10 years\b/i,
  /\b13 years\b/i,
  /\bArchitect\b/,
  /contact form is built/i,
  /Eliminated manual rework/i,
  /instantly legible/i,
  /\bproduction platform\b/i,
  /CLM-015/,
  /CLM-001/,
  /CLM-010/,
];

describe("C2.1 homepage content", () => {
  it("uses the confirmed LinkedIn profile", () => {
    expect(LINKEDIN_URL).toBe("https://www.linkedin.com/in/nastya-cranley/");
  });

  it("uses the proposed hero and keeps it free of titles, durations, and outcome claims", () => {
    expect(hero).toEqual({
      display: "Knowledge & Systems Design",
      topics: "Information Architecture · Systems Thinking · Enablement · AI Orchestration",
    });
    const proposed = [
      hero.display,
      hero.topics,
      contactLead,
      ...principles.flatMap((item) => [item.title, item.text]),
      ...work.flatMap((item) => [item.title, item.body, item.topics]),
    ].join(" ");
    for (const pattern of FORBIDDEN) expect(proposed).not.toMatch(pattern);
    expect(proposed).not.toMatch(/\bNastya\b|\bShe\b|\bHer\b/);
    expect(contactLead).toBe("Have a complex challenge worth untangling? I'd love to hear about it.");
    expect(editorialReview.map((line) => line.id)).toEqual([
      "hero-display",
      "hero-topics",
      "work-seagen-title",
      "work-axys-title",
      "contact-lead",
      "heading-work",
      "heading-capabilities",
      "heading-contact",
    ]);
    expect(editorialReview.every((line) => line.state === "proposed")).toBe(true);
  });

  it("links both work cards to their case studies", () => {
    expect(work.map((item) => item.plannedRoute)).toEqual(["/work/seagen", "/work/axys"]);
    expect(work.map((item) => item.logoAlt)).toEqual(["Seagen", "RedSail Technologies"]);
    expect(work[0].title).toBe("Solving Report Chaos in Cancer Research");
    expect(work[0].body).toBe("Built a scalable self-serve reporting system for 1,000+ Power BI reports");
    expect(work[0].topics).toBe("Documentation • Research • Data Visualization • Design System • Enablement");
    expect(work[1].title).toBe("Knowledge System for LTC Pharmacy Platform");
    expect(work[1].body).toBe(
      "Translated pharmacy domain expertise into structured systems that product and engineering teams could build on.",
    );
    expect(work[1].topics).toBe("Informational Architecture • User Enablement System • Documentation • Governance");
    expect(work[0].href).toBe("/work/seagen");
    expect(work[1].href).toBe("/work/axys");
    expect(work[0].pending).toBeNull();
    expect(work[1].pending).toBeNull();
  });

  it("states three core principles without the old capability list", () => {
    expect(principles.map((item) => item.title)).toEqual([
      "Documentation and knowledge",
      "Team enablement",
      "Structured over improvised",
    ]);
    expect(principles[0].text).toBe("Every system needs a source of truth that teams and AI can build on.");
    expect(principles[1].text).toBe("The goal is teams that can work without me in the room.");
    expect(principles[2].text).toBe("Decisions documented become assets. Decisions undocumented become debt.");
    expect(principles.map((item) => item.text).join(" ")).not.toMatch(/proficiency|Neo4j|retrieval-augmented/i);
  });

  it("keeps all seven badges and links each one to its certificate", () => {
    expect(certifications).toHaveLength(7);
    expect(certifications.map((item) => item.name)).toEqual([
      "Nielsen Norman Group, UX Certified Master",
      "AIPMM Certified Digital Product Manager",
      "LUMA Institute Certified Practitioner",
      "Google Data Analytics Certificate, Coursera",
      "Google Business Intelligence Certificate, Coursera",
      "Google Project Management Certificate, Coursera",
      "IBM AI Developer Professional Certificate, Powered by Coursera",
    ]);
    expect(certifications[0].href).toBe("/certificates/nng-ux-master.pdf");
    expect(certifications[2].href).toBe("/certificates/luma-practitioner.pdf");
    expect(certifications[6].href).toBe(
      "https://www.credly.com/badges/299a8441-6de5-4e1d-84a8-7a097de058a2/public_url",
    );
    for (const item of certifications) {
      expect(item.href?.startsWith("https://") || item.href?.startsWith("/certificates/")).toBe(true);
      expect(item.image.startsWith("/images/certs/")).toBe(true);
      if (item.href?.startsWith("/certificates/")) {
        expect(existsSync(path.join(process.cwd(), "public", item.href))).toBe(true);
      }
    }
  });

  it("keeps the three quotations in their authors' voices, with names and portraits", () => {
    expect(testimonials.map((item) => item.name)).toEqual(["Ev Kara", "Judith Baker", "Tabb Stringer"]);
    expect(testimonials.map((item) => item.image)).toEqual([
      "/images/people/ev-kara.png",
      "/images/people/judith-baker.png",
      "/images/people/tabb-stringer.png",
    ]);
    expect(testimonials[1].role).toMatch(/colleague/);
    expect(testimonials[1].role).not.toMatch(/colleage/);
    for (const item of testimonials) {
      expect(item.quote.length).toBeGreaterThan(40);
      expect(item.quote.startsWith("“")).toBe(false);
    }
  });
});
