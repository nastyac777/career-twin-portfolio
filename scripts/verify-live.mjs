import { spawnSync } from "node:child_process";
import { PRODUCTION_ORIGIN } from "./pages-project.mjs";

const CLAIM_IDS = [
  "CLM-003",
  "CLM-004",
  "CLM-005",
  "CLM-006",
  "CLM-007",
  "CLM-008",
  "CLM-009",
  "CLM-011",
  "CLM-013",
  "CLM-014",
  "CLM-016",
  "CLM-017",
  "CLM-018",
  "CLM-019",
];

function fail(message) {
  console.error(`live check failed: ${message}`);
  process.exit(1);
}

function curl(args) {
  return spawnSync("curl", ["-sS", ...args], { encoding: "utf8" });
}

function get(url) {
  let last = "";
  for (let attempt = 1; attempt <= 8; attempt += 1) {
    const result = curl(["-L", "--max-redirs", "5", url]);
    if (result.status === 0 && result.stdout) return result.stdout;
    last = result.stderr || `status ${result.status}`;
    spawnSync("sleep", ["2"]);
  }
  fail(`${url} did not respond (${last.trim()})`);
}

function headers(url) {
  const result = curl(["-D", "-", "-o", "/dev/null", "--max-redirs", "0", url]);
  if (result.status !== 0) fail(`${url} headers failed: ${result.stderr}`);
  return result.stdout;
}

/**
 * Confirm the uploaded site, not only the local dist.
 * @param {string} base
 * @param {"preview" | "production"} mode
 */
export function verifyLive(base, mode) {
  const origin = base.replace(/\/$/, "");
  const home = get(`${origin}/`);
  const gallery = get(`${origin}/gallery/`);
  const talk = get(`${origin}/talk/`);
  const robots = get(`${origin}/robots.txt`);
  const seagen = headers(`${origin}/seagen-new.html`).toLowerCase();
  const axys = headers(`${origin}/axys-systems.html`).toLowerCase();
  const nng = headers(`${origin}/certificates/nng-ux-master.pdf`).toLowerCase();
  const luma = headers(`${origin}/certificates/luma-practitioner.pdf`).toLowerCase();

  if (!home.includes('href="/certificates/nng-ux-master.pdf"')) fail("NN/g badge is not linked");
  if (!home.includes('href="/certificates/luma-practitioner.pdf"')) fail("LUMA badge is not linked");
  if (!nng.includes("http/2 200") && !nng.includes("http/1.1 200")) fail("NN/g PDF is not available");
  if (!nng.includes("application/pdf")) fail("NN/g certificate is not a PDF");
  if (!luma.includes("application/pdf")) fail("LUMA certificate is not a PDF");
  if (!/location:\s+\S*\/work\/seagen\b/.test(seagen)) fail("Seagen legacy URL did not redirect");
  if (!/location:\s+\S*\/work\/axys\b/.test(axys)) fail("AXYS legacy URL did not redirect");
  if (!gallery.includes("noindex")) fail("gallery is indexable");
  for (const id of CLAIM_IDS) {
    if (!talk.includes(id)) fail(`live talk page is missing ${id}`);
  }
  if (talk.includes("CLM-901")) fail("live talk page includes the fixture claim");
  if (!talk.includes("scripted")) fail("live talk page is not scripted");

  if (mode === "preview") {
    if (!home.includes("noindex")) fail("preview homepage is indexable");
    if (home.includes('rel="canonical"') || home.includes('property="og:url"')) {
      fail("preview homepage advertises a public URL");
    }
    if (!robots.includes("Disallow: /")) fail("preview robots.txt does not disallow crawling");
    console.log(`Preview is noindex at ${origin}`);
    return;
  }

  if (!home.includes(`rel="canonical" href="${PRODUCTION_ORIGIN}/"`)) {
    fail("production homepage canonical is missing");
  }
  if (!home.includes(`property="og:url" content="${PRODUCTION_ORIGIN}/"`)) {
    fail("production homepage social URL is missing");
  }
  if (home.includes("noindex")) fail("production homepage is still noindex");
  if (!robots.includes("Allow: /") || !robots.includes(`${PRODUCTION_ORIGIN}/sitemap.xml`)) {
    fail("production robots.txt is not the public policy");
  }
  const sitemap = get(`${origin}/sitemap.xml`);
  if (sitemap.includes("/gallery")) fail("live sitemap includes the gallery");
  for (const loc of [
    `${PRODUCTION_ORIGIN}/`,
    `${PRODUCTION_ORIGIN}/work/seagen`,
    `${PRODUCTION_ORIGIN}/work/axys`,
    `${PRODUCTION_ORIGIN}/talk`,
  ]) {
    if (!sitemap.includes(loc)) fail(`live sitemap is missing ${loc}`);
  }
  console.log(`Production site verified at ${origin}`);
}
