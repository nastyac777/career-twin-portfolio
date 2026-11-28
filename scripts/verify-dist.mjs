import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { PRODUCTION_ORIGIN } from "./pages-project.mjs";

const root = path.resolve("dist");

const PUBLIC_PAGES = ["index.html", "work/seagen/index.html", "work/axys/index.html", "talk/index.html"];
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

function read(relative) {
  return readFileSync(path.join(root, relative), "utf8");
}

function fail(message) {
  console.error(`dist check failed: ${message}`);
  process.exit(1);
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else files.push(full);
  }
  return files;
}

/**
 * Refuse a build that is the wrong release mode, includes a Worker, or carries private material.
 * @param {"preview" | "production"} mode
 */
export function verifyDist(mode) {
  if (!existsSync(root)) fail("dist/ is missing. Build before deploying.");
  if (existsSync(path.join(root, "_worker.js")) || existsSync(path.join(root, "api"))) {
    fail("dist contains a Worker or /api. This site deploys static files only.");
  }

  const home = read("index.html");
  const gallery = read("gallery/index.html");
  const robots = read("robots.txt");
  const redirects = read("_redirects");
  const talk = read("talk/index.html");

  for (const file of ["certificates/nng-ux-master.pdf", "certificates/luma-practitioner.pdf"]) {
    if (!existsSync(path.join(root, file))) fail(`${file} is missing`);
  }
  if (!home.includes('href="/certificates/nng-ux-master.pdf"')) fail("NN/g badge is not linked");
  if (!home.includes('href="/certificates/luma-practitioner.pdf"')) fail("LUMA badge is not linked");
  if (!redirects.includes("/seagen-new.html /work/seagen 301")) fail("Seagen redirect is missing");
  if (!redirects.includes("/axys-systems.html /work/axys 301")) fail("AXYS redirect is missing");
  if (!gallery.includes("noindex")) fail("gallery must stay noindex");
  if (gallery.includes('rel="canonical"') || gallery.includes('property="og:url"')) {
    fail("gallery must not advertise a canonical or social URL");
  }

  for (const id of CLAIM_IDS) {
    if (!talk.includes(id)) fail(`talk page is missing approved claim ${id}`);
  }
  if (talk.includes("CLM-901")) fail("talk page includes the gallery fixture claim");
  if (!talk.includes("&quot;scripted&quot;") && !talk.includes('"scripted"')) {
    fail("talk page is not using the scripted twin");
  }

  const forbidden = ["visitor-secret", "CLOUDFLARE_API_TOKEN", "BEGIN PRIVATE KEY", "neo4j://", "TWIN_VISITOR_KEY"];
  for (const file of walk(root)) {
    if (file.endsWith(".pdf") || file.endsWith(".png") || file.endsWith(".jpg") || file.endsWith(".woff2")) continue;
    const text = readFileSync(file, "utf8");
    for (const needle of forbidden) {
      if (text.includes(needle)) fail(`${path.relative(root, file)} contains ${needle}`);
    }
  }

  if (mode === "preview") {
    for (const page of PUBLIC_PAGES) {
      const html = read(page);
      if (!html.includes("noindex")) fail(`${page} is missing noindex`);
      if (html.includes('rel="canonical"') || html.includes('property="og:url"')) {
        fail(`${page} advertises a public URL in a preview build`);
      }
    }
    if (robots !== "User-agent: *\nDisallow: /\n") fail("preview robots.txt must disallow crawling");
    return;
  }

  if (mode !== "production") fail(`unknown dist mode ${mode}`);
  const canonicals = {
    "index.html": `${PRODUCTION_ORIGIN}/`,
    "work/seagen/index.html": `${PRODUCTION_ORIGIN}/work/seagen`,
    "work/axys/index.html": `${PRODUCTION_ORIGIN}/work/axys`,
    "talk/index.html": `${PRODUCTION_ORIGIN}/talk`,
  };
  for (const [page, canonical] of Object.entries(canonicals)) {
    const html = read(page);
    if (html.includes("noindex")) fail(`${page} is still noindex`);
    if (!html.includes(`rel="canonical" href="${canonical}"`)) fail(`${page} canonical is not ${canonical}`);
    if (!html.includes(`property="og:url" content="${canonical}"`)) fail(`${page} social URL is not ${canonical}`);
  }
  const expectedRobots = `User-agent: *\nAllow: /\nSitemap: ${PRODUCTION_ORIGIN}/sitemap.xml\n`;
  if (robots !== expectedRobots) fail("production robots.txt is not the public policy");
  const sitemap = read("sitemap.xml");
  for (const loc of Object.values(canonicals)) {
    if (!sitemap.includes(`<loc>${loc}</loc>`)) fail(`sitemap is missing ${loc}`);
  }
  if (sitemap.includes("/gallery")) fail("sitemap includes the gallery");
}
