import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { axysNodes, axysWording } from "./axys";

const published = readFileSync(path.join(__dirname, "axys.published.txt"), "utf8");

describe("AXYS case study wording", () => {
  it("matches the published page, including the original typo and outcome sentences", () => {
    expect(axysWording()).toBe(published);
    expect(published).toContain("DEVLEOPER'S DESIGN SYSTEM:");
    expect(published).toContain("FINAL RESULT: A TAB-STYLE UI CONTROL AND OVERLAY MENU:");
    expect(published).toContain("User testing showed improved scanning and findability");
    expect(published).toContain("This reduced UI inconsistency");
    expect(published).toContain("ENABLEMENT ECOSYSTEM");
    expect(published).toContain("opened via menu");
  });

  it("keeps the eighteen published images in their original order", () => {
    expect(axysNodes.filter((node) => node.type === "image").map((node) => node.src)).toEqual([
      "/images/axys/logo.png",
      "/images/axys/research.png",
      "/images/axys/card-sort.png",
      "/images/axys/page-types.png",
      "/images/axys/hierarchy.png",
      "/images/axys/nav-vertical.png",
      "/images/axys/nav-flyout.png",
      "/images/axys/nav-final.png",
      "/images/axys/uxpin-1.png",
      "/images/axys/icons.png",
      "/images/axys/uxpin-2.png",
      "/images/axys/confluence-1.png",
      "/images/axys/confluence-2.png",
      "/images/axys/confluence-3.png",
      "/images/axys/developer-1.png",
      "/images/axys/developer-2.png",
      "/images/axys/developer-3.png",
      "/images/axys/example-screen.png",
    ]);
  });

  it("keeps the published video beside the opening", () => {
    const video = axysNodes.find((node) => node.type === "video");
    expect(video).toMatchObject({ src: "https://www.youtube.com/embed/8DDc6MjmW4w?wmode=opaque" });
    expect(axysNodes.indexOf(video!)).toBeLessThan(axysNodes.findIndex((node) => node.type === "prose" && node.runs.some((run) => run.text.startsWith("AXYS is"))));
  });
});
