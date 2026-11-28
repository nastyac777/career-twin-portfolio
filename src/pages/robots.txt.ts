import type { APIRoute } from "astro";
import { robotsTxt } from "../site/release";

export const GET: APIRoute = () =>
  new Response(robotsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
