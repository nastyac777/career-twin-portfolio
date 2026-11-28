/** Existing Cloudflare Pages project. Direct upload only; this is not a Worker. */
export const PROJECT_NAME = "career-twin";

/**
 * Production branch. A deployment to this branch replaces https://career-twin-85b.pages.dev
 * and any custom domain attached to the project.
 */
export const PRODUCTION_BRANCH = "main";

/**
 * Preview branch. Cloudflare serves it at a branch alias and does not replace production.
 * This name must stay different from PRODUCTION_BRANCH.
 */
export const PREVIEW_BRANCH = "preview";

export const PRODUCTION_URL = "https://career-twin-85b.pages.dev";
export const PREVIEW_URL = "https://preview.career-twin-85b.pages.dev";

/** Public origin. Keep this identical to PUBLIC_ORIGIN in src/site/release.ts. */
export const PRODUCTION_ORIGIN = "https://nastya-cranley.com";
