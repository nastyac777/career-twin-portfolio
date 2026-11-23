import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { seagenNodes, seagenWording } from "./seagen";

const published = readFileSync(path.join(__dirname, "seagen.published.txt"), "utf8");

describe("Seagen case study wording", () => {
  it("matches the published page, including the original typos and outcome section", () => {
    expect(seagenWording()).toBe(published);
    expect(published).toContain("COMPONENT LIBRARY POWR BI (.PBIX) FILE");
    expect(published).toContain("STANDARDIZED POWER BI TEMPALTES (.PBIX)");
    expect(published).toContain("Systems Architect. I partnered");
    expect(published).toContain("This eliminated manual rework");
    expect(published).toContain("SUCCESS METRICS");
    expect(published).toContain("Business ROI:");
  });

  it("keeps the twenty published images in their original order", () => {
    expect(seagenNodes.filter((node) => node.type === "image").map((node) => node.src)).toEqual([
      "/images/seagen/logo.png",
      "/images/seagen/user-research.png",
      "/images/seagen/audit.png",
      "/images/seagen/framework.png",
      "/images/seagen/library-1.png",
      "/images/seagen/library-2.png",
      "/images/seagen/library-3.png",
      "/images/seagen/library-4.png",
      "/images/seagen/template-1.png",
      "/images/seagen/template-2.png",
      "/images/seagen/template-3.png",
      "/images/seagen/documentation-1.png",
      "/images/seagen/documentation-2.png",
      "/images/seagen/documentation-3.png",
      "/images/seagen/reference-1.png",
      "/images/seagen/reference-2.png",
      "/images/seagen/reference-3.png",
      "/images/seagen/reference-4.png",
      "/images/seagen/json.png",
      "/images/seagen/success-metrics.png",
    ]);
  });
});
