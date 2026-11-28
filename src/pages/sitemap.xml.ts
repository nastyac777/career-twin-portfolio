import type { APIRoute } from "astro";
import { sitemapXml } from "../site/release";

export const GET: APIRoute = () =>
  new Response(sitemapXml(), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
