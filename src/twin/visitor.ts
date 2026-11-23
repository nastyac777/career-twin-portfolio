/**
 * Production visitor identity. The ledger stores only a hash of this value.
 *
 * The identifier is an HMAC of the Cloudflare edge address and the UTC month, keyed
 * with a server secret. It rotates when the month changes or when the secret is replaced.
 * A rotation starts a new rate-limit bucket. The dollar budget resets on its own month
 * boundary inside the ledger.
 *
 * Shared networks (a household, an office, or a mobile carrier) share one bucket, so one
 * busy address can use up the 10-per-10-minutes and 40-per-day limits for everyone behind it.
 * Only the Cloudflare header CF-Connecting-IP is read. X-Forwarded-For is ignored because
 * a client can set it. If Cloudflare has not supplied an address, the caller must not invent one.
 */

export function visitorPeriod(now: number): string {
  const date = new Date(now);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function edgeAddress(headers: Headers): string | null {
  const value = headers.get("CF-Connecting-IP")?.trim() ?? "";
  if (!value || value.length > 80 || /[\s,]/.test(value)) return null;
  return value;
}

export async function productionVisitorKey(secret: string, address: string, now: number): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`${visitorPeriod(now)}\n${address}`),
  );
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
