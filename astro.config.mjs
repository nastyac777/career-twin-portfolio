// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";

// Astro: site structure, pages, SEO. React: interactive islands (chat, evidence drawer).
// Cloudflare is the intended hosting target (roadmap D26, provisional). No adapter is
// installed yet: nothing is deployed, and the adapter is chosen with the deployment ADR.
export default defineConfig({
  integrations: [react()],
  devToolbar: { enabled: false },
});
