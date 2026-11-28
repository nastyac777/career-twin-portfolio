// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";

// Astro: site structure, pages, SEO. React: interactive islands (chat, evidence drawer).
// Cloudflare is the intended hosting target (roadmap D26, provisional). No adapter is
// installed yet: nothing is deployed, and the adapter is chosen with the deployment ADR.
export default defineConfig({
  site: "https://www.nastyacranley.com",
  integrations: [react()],
  devToolbar: { enabled: false },
  vite: {
    plugins: [
      {
        name: "twin-talk-dev",
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            const url = req.url?.split("?")[0];
            if (url !== "/api/talk") return next();
            if (req.method !== "POST") {
              res.statusCode = 405;
              res.setHeader("content-type", "application/json");
              res.end(JSON.stringify({ error: "method" }));
              return;
            }
            const chunks = [];
            for await (const chunk of req) chunks.push(chunk);
            const request = new Request("http://127.0.0.1/api/talk", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: Buffer.concat(chunks),
            });
            try {
              const { handleLocalTalk } = await server.ssrLoadModule(
                new URL("./src/twin/local-talk.ts", import.meta.url).pathname,
              );
              const response = await handleLocalTalk(request, process.env);
              res.statusCode = response.status;
              res.setHeader("content-type", "application/json");
              res.end(await response.text());
            } catch {
              res.statusCode = 503;
              res.setHeader("content-type", "application/json");
              res.end(JSON.stringify({ error: "unavailable" }));
            }
          });
        },
      },
    ],
  },
});
