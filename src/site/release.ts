/** Public origin for V1. Preview builds do not advertise this host as indexable. */
export const PUBLIC_ORIGIN = "https://www.nastyacranley.com";

/** Visitor pages. The component gallery stays out of the sitemap. */
export const PUBLIC_PATHS = ["/", "/work/seagen", "/work/axys", "/talk"] as const;

/**
 * TWIN_RELEASE=1 is the public production build. Any other value, including unset,
 * is a preview: pages stay noindex and robots.txt disallows crawling.
 */
export function isPublicRelease(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.TWIN_RELEASE === "1";
}

export function canonicalUrl(pathname: string): string {
  const path = pathname === "/" ? "/" : pathname.replace(/\/$/, "");
  return new URL(path, PUBLIC_ORIGIN).href;
}

export function sitemapXml(): string {
  const urls = PUBLIC_PATHS.map((path) => `  <url><loc>${canonicalUrl(path)}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function robotsTxt(env: NodeJS.ProcessEnv = process.env): string {
  if (!isPublicRelease(env)) return "User-agent: *\nDisallow: /\n";
  return `User-agent: *\nAllow: /\nSitemap: ${canonicalUrl("/sitemap.xml")}\n`;
}
