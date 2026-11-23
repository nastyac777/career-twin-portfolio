# career-twin

Public application for the Career Digital Twin (project P-005, MVP 1). **Local workspace only.** Not deployed. No remote exists yet.

The local chat answers from the approved public bundle (`src/content/registry-bundle.json`, version `b1-72c4df500550`, 14 claims). Homepage copy is still mockup text. The component gallery still uses the labeled synthetic fixture so it can show a verified claim. The product plan and the agent specification live in the private `nastya-os` workspace: `plans/MVP-PLAN.md` and `docs/engineering/SPEC-TWIN-001-agent.md`.

## Run

```bash
npm install        # free, local packages only
npm run dev        # http://localhost:4321/ (local only)
npm test           # Vitest
npm run check      # Astro and TypeScript diagnostics
npm run build      # static build (local)
```

Pages: `/` (landing and Twin chat), `/gallery` (every component in its states).

## Stack (Astro and TypeScript are provisional, decision D26)

- **Astro:** site structure, pages, SEO. **React:** the chat, evidence drawer, and other dynamic components. **TypeScript** throughout.
- No Cloudflare adapter yet. Hosting is the intended target but nothing is configured or deployed.

## Layout

| Path | Contents |
|---|---|
| `src/twin/` | Bundle schema and verifier, the four agent tools, the scripted A0 agent, answer validator, draft copy (`copy.ts`), and the local AI path (`mode.ts`, `talk-api.ts`, `workers-ai.ts`) |
| `src/content/` | `registry-bundle.json`: the approved 14 claims the chat loads. `fixture-bundle.json`: synthetic claims for tests and the gallery |
| `src/components/ui`, `chat`, `site`, `gallery` | Primitives, chat components, site shell, gallery |
| `src/styles/` | Design tokens and component CSS |

## Rules that this code enforces (tests in `src/**/*.test.ts`)

- The public bundle is verified at build time: schema allowlist, unique and sorted IDs, recomputed hash, safe citations. A release build (`TWIN_RELEASE=1`) refuses a `fixture` bundle.
- The agent has four read-only tools and no way to send anything. Every answer is validated: citations exist, no verification wording for owner-reported claims, no first-person career claims.
- Nothing private belongs here: no Neo4j, Drive, Sheet, credentials, or Career OS material. `.gitignore` excludes secrets and private folders.

## Not built yet

Playwright and axe checks, CI, secret scanning, and Cloudflare deployment. `src/worker/index.ts` is the production-shaped entry and `wrangler.jsonc` points it at the static build. Local runtime checks use `wrangler.local.jsonc`, which omits the Workers AI binding. Neither config has been deployed. `/talk` uses the scripted agent unless the server environment sets `TWIN_AI=1`. The browser does not receive an API token or an account id. The approved bundle has not been deployed.
