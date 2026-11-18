import { z } from "zod";
import type { Bundle } from "./types";

/** Thrown for any bundle problem. Carries rule codes only, never claim text or URLs. */
export class BundleError extends Error {
  readonly codes: string[];
  constructor(codes: string[]) {
    super(`Bundle rejected. Rule codes: ${[...new Set(codes)].join(", ")}`);
    this.name = "BundleError";
    this.codes = [...new Set(codes)];
  }
}

const BLOCKED_HOSTS = new Set(["localhost", "drive.google.com", "docs.google.com", "sheets.google.com"]);

/** Safe-citation rule, plan 4.11. Applied again on the application side. */
export function isSafeCitationUrl(raw: string): boolean {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048) return false;
  if (/\s/.test(raw)) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (url.username !== "" || url.password !== "") return false;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (host === "") return false;
  if (host.startsWith("[")) return false; // IPv6 literal
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return false; // IPv4 literal
  if (host === "localhost" || host.endsWith(".localhost")) return false;
  if (host.endsWith(".local")) return false;
  if (BLOCKED_HOSTS.has(host)) return false;
  if (host === "googleusercontent.com" || host.endsWith(".googleusercontent.com")) return false;
  return true;
}

const claimSchema = z.strictObject({
  id: z.string().regex(/^CLM-\d{3,}$/),
  text: z.string().refine((t) => t.trim().length > 0),
  evidence_status: z.enum(["verified", "owner-reported"]),
  confidence: z.enum(["high", "medium", "low"]),
  citation: z.strictObject({ url: z.string() }).nullable(),
});

const bundleSchema = z.strictObject({
  schema_version: z.literal(1),
  bundle_version: z.string().regex(/^b1-[0-9a-f]{12}$/),
  content_hash: z.string().regex(/^[0-9a-f]{64}$/),
  source: z.enum(["registry", "fixture"]),
  claims: z.array(claimSchema),
});

/** Validate shape, allowlist, vocabulary, and citation safety. Does not check the hash. */
export function parseBundle(data: unknown): Bundle {
  const result = bundleSchema.safeParse(data);
  if (!result.success) throw new BundleError(["schema"]);
  const bundle = result.data as Bundle;
  const codes: string[] = [];
  for (const c of bundle.claims) {
    if (c.citation && !isSafeCitationUrl(c.citation.url)) codes.push("citation");
  }
  if (codes.length) throw new BundleError(codes);
  return bundle;
}
