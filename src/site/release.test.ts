import { describe, expect, it } from "vitest";
import { canonicalUrl, isPublicRelease, PUBLIC_PATHS, robotsTxt, sitemapXml } from "./release";

describe("public release switch", () => {
  it("stays a preview unless TWIN_RELEASE is exactly 1", () => {
    expect(isPublicRelease({})).toBe(false);
    expect(isPublicRelease({ TWIN_RELEASE: "0" })).toBe(false);
    expect(isPublicRelease({ TWIN_RELEASE: "true" })).toBe(false);
    expect(isPublicRelease({ TWIN_RELEASE: "1" })).toBe(true);
  });

  it("hides the preview from crawlers and publishes a sitemap only for the public build", () => {
    expect(robotsTxt({})).toBe("User-agent: *\nDisallow: /\n");
    expect(robotsTxt({})).not.toMatch(/Sitemap:/);
    const pub = robotsTxt({ TWIN_RELEASE: "1" });
    expect(pub).toMatch(/Allow: \//);
    expect(pub).toContain("Sitemap: https://nastya-cranley.com/sitemap.xml");
  });

  it("lists the four public pages and not the gallery", () => {
    const xml = sitemapXml();
    for (const path of PUBLIC_PATHS) expect(xml).toContain(`<loc>${canonicalUrl(path)}</loc>`);
    expect(xml).not.toContain("/gallery");
    expect(canonicalUrl("/work/seagen")).toBe("https://nastya-cranley.com/work/seagen");
    expect(canonicalUrl("/")).toBe("https://nastya-cranley.com/");
  });
});
