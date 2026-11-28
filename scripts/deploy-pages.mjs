import { spawnSync } from "node:child_process";
import { PREVIEW_BRANCH, PREVIEW_URL, PRODUCTION_BRANCH, PRODUCTION_URL, PROJECT_NAME } from "./pages-project.mjs";
import { verifyDist } from "./verify-dist.mjs";
import { verifyLive } from "./verify-live.mjs";

if (PREVIEW_BRANCH === PRODUCTION_BRANCH) {
  console.error("Preview and production branches are the same. Refusing to deploy.");
  process.exit(1);
}

const mode = process.argv[2];
if (mode !== "preview" && mode !== "production") {
  console.error("Usage: node scripts/deploy-pages.mjs <preview|production>");
  process.exit(1);
}

const branch = mode === "production" ? PRODUCTION_BRANCH : PREVIEW_BRANCH;
if (mode === "preview" && branch === PRODUCTION_BRANCH) {
  console.error("A preview deploy cannot target the production branch.");
  process.exit(1);
}

const env = { ...process.env };
if (mode === "production") env.TWIN_RELEASE = "1";
else delete env.TWIN_RELEASE;

console.log(`Building ${mode} site for Pages branch ${branch}.`);
const build = spawnSync("npm", ["run", "build"], { stdio: "inherit", env });
if (build.status !== 0) process.exit(build.status ?? 1);

verifyDist(mode);

const hash = git(["rev-parse", "HEAD"]);
const dirty = git(["status", "--porcelain"]);
const args = [
  "wrangler",
  "pages",
  "deploy",
  "dist",
  "--project-name",
  PROJECT_NAME,
  "--branch",
  branch,
  "--commit-hash",
  hash,
];
if (dirty) args.push("--commit-dirty");

console.log(`Uploading static files to ${PROJECT_NAME} branch ${branch}.`);
const upload = spawnSync("npx", args, { stdio: "inherit", env: process.env });
if (upload.status !== 0) process.exit(upload.status ?? 1);

const url = mode === "production" ? PRODUCTION_URL : PREVIEW_URL;
verifyLive(url, mode);

function git(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  if (result.status !== 0) {
    console.error(result.stderr);
    process.exit(result.status ?? 1);
  }
  return result.stdout.trim();
}
