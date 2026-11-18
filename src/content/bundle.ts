import { verifyBundle } from "../twin/bundle-verify";
import fixture from "./fixture-bundle.json";

/**
 * Build-time bundle loading (plan 4.11, "Application side"). Node only: runs in Astro frontmatter.
 * A release build (TWIN_RELEASE=1) refuses a fixture bundle (REQ-PUB-016). Local previews accept it
 * and label themselves as synthetic.
 */
export function loadBundle() {
  const release = process.env.TWIN_RELEASE === "1";
  return verifyBundle(JSON.parse(JSON.stringify(fixture)), { release });
}
