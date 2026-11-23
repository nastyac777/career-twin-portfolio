import { verifyBundle } from "../twin/bundle-verify";
import fixture from "./fixture-bundle.json";
import registry from "./registry-bundle.json";

/**
 * Build-time bundle loading (plan 4.11, "Application side"). Node only: runs in Astro frontmatter.
 * The local preview and a release build both load the approved public bundle (`source: "registry"`).
 * A release build still refuses the synthetic fixture (REQ-PUB-016). The fixture remains for the
 * specification scenarios and the component gallery, which need evidence states this bundle does not have.
 */
export function loadBundle() {
  const release = typeof process !== "undefined" && process.env.TWIN_RELEASE === "1";
  return verifyBundle(JSON.parse(JSON.stringify(registry)), { release });
}

/** Synthetic claims for the design-system gallery only. Never the visitor-facing agent. */
export function loadFixtureBundle() {
  return verifyBundle(JSON.parse(JSON.stringify(fixture)), { release: false });
}
