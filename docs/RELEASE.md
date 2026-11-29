# Releasing the public site

The live site is a static Cloudflare Pages project named `career-twin`. Wrangler uploads the `dist/` directory. Nothing in this workflow deploys a Worker, Workers AI, a Durable Object, or `/api/talk`.

Do not run `wrangler deploy`. That command reads `wrangler.jsonc` and would publish the unused Worker configuration. Do not add `pages_build_output_dir` to that file.

A deployment is not automatic. Run one of the commands below only after the owner approves that release.

## Two branches

| | Preview | Production |
|---|---|---|
| Command | `npm run deploy:preview` | `npm run deploy:production` |
| Build | `TWIN_RELEASE` unset | `TWIN_RELEASE=1` |
| Pages branch | `preview` | `main` |
| Address | https://preview.career-twin-85b.pages.dev | https://nastya-cranley.com |
| Search | noindex, robots disallow | public pages indexable; gallery stays noindex |

`main` is the Pages production branch. A deployment to `main` replaces the live site. The preview command refuses to upload to `main`. It rebuilds without `TWIN_RELEASE` and uploads only to the `preview` branch, which Cloudflare serves on its own alias.

Both commands check the built files before uploading. They reject a Worker file, `/api`, a missing certificate, the gallery fixture claim on the talk page, and a build whose indexing does not match the command. After the upload they request the branch address and check the same rules there.

`npm run build` by itself is a preview build. It does not upload anything.

## Before a production release

1. `npm test`
2. `npm run check`
3. Review the pages that changed, including both certificate links.
4. `npm run deploy:production` only after the owner approves publication.

The production command builds with `TWIN_RELEASE=1`, checks canonical URLs for `/`, `/work/seagen`, `/work/axys`, and `/talk`, keeps `/gallery` noindex and out of the sitemap, and uploads that `dist/` to branch `main`.

## Preview for review

`npm run deploy:preview` returns the preview alias above. That address is publicly reachable. It is not access-protected, and it does not replace production.

## Domain

The public site is https://nastya-cranley.com. `www.nastya-cranley.com` redirects permanently to that address and is the address for new resumes. The zone is on this Cloudflare account.

`www.nastyacranley.com` is retired. Its homepage permanently redirects to https://nastya-cranley.com/. On November 29, 2026 the owner decided that old paths on that domain do not need to redirect. Mail for `nastyacranley.com` stays at GoDaddy. Leave its nameservers, address record, and MX records alone. Do not change `elyshub.com`.

Canonical URLs, the sitemap, and social metadata use `https://nastya-cranley.com`. The approved claims bundle is not edited during a domain release. Its citations still name the older portfolio addresses. The MVP 1 closeout is in the private planning workspace at `archive/MVP1-RELEASE.md`. MVP 2 is on hold.

## What stays off

- `TWIN_AI` stays unset. The talk page answers in the browser from the approved 14-claim bundle.
- Do not edit `src/content/registry-bundle.json` in a release deploy.
- Do not push to GitHub unless the owner asks.
- Do not change Cloudflare billing or turn on a paid product. Custom domains on this Pages project are part of the existing project, not a new plan.
