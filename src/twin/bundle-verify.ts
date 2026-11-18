import { createHash } from "node:crypto";
import { BundleError, parseBundle } from "./bundle-schema";
import type { Bundle, Claim } from "./types";

/** Recursively sort object keys. Strings, null, arrays, and objects only (no numbers in claims). */
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value as object)
        .sort()
        .map((k) => [k, sortKeys((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
}

/**
 * Canonical claims array: keys sorted, compact separators, unicode unescaped.
 * Equals Python `json.dumps(claims, sort_keys=True, separators=(",", ":"), ensure_ascii=False)`.
 */
export function canonicalClaimsJson(claims: Claim[]): string {
  return JSON.stringify(sortKeys(claims));
}

export function computeContentHash(claims: Claim[]): string {
  return createHash("sha256").update(canonicalClaimsJson(claims), "utf8").digest("hex");
}

/** Build-time verification (plan 4.11, "Application side"). Node only. */
export function verifyBundle(data: unknown, opts: { release?: boolean } = {}): Bundle {
  const bundle = parseBundle(data);
  const codes: string[] = [];
  if (bundle.claims.length === 0) codes.push("empty");
  const ids = bundle.claims.map((c) => c.id);
  if (new Set(ids).size !== ids.length) codes.push("duplicate_id");
  const sorted = [...ids].sort();
  if (ids.some((id, i) => id !== sorted[i])) codes.push("order");
  const hash = computeContentHash(bundle.claims);
  if (hash !== bundle.content_hash) codes.push("hash");
  if (bundle.bundle_version !== `b1-${hash.slice(0, 12)}`) codes.push("version");
  if (opts.release && bundle.source !== "registry") codes.push("fixture_in_release");
  if (codes.length) throw new BundleError(codes);
  return bundle;
}
