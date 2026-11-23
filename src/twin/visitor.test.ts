import { describe, expect, it } from "vitest";
import { edgeAddress, productionVisitorKey, visitorPeriod } from "./visitor";

const SECRET = "visitor-secret-value";
const ADDRESS = "203.0.113.10";
const NOVEMBER = Date.UTC(2026, 10, 21);
const DECEMBER = Date.UTC(2026, 11, 1);

describe("production visitor key", () => {
  it("rotates with the month and the secret, and does not contain the address", async () => {
    const first = await productionVisitorKey(SECRET, ADDRESS, NOVEMBER);
    const same = await productionVisitorKey(SECRET, ADDRESS, NOVEMBER + 86_400_000);
    const nextMonth = await productionVisitorKey(SECRET, ADDRESS, DECEMBER);
    const otherSecret = await productionVisitorKey("another-secret-value", ADDRESS, NOVEMBER);
    const otherAddress = await productionVisitorKey(SECRET, "203.0.113.11", NOVEMBER);
    expect(visitorPeriod(NOVEMBER)).toBe("2026-11");
    expect(visitorPeriod(DECEMBER)).toBe("2026-12");
    expect(same).toBe(first);
    expect(nextMonth).not.toBe(first);
    expect(otherSecret).not.toBe(first);
    expect(otherAddress).not.toBe(first);
    expect(first).not.toContain(ADDRESS);
    expect(first).not.toContain(SECRET);
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it("reads only the Cloudflare edge address", () => {
    const headers = new Headers({ "CF-Connecting-IP": ADDRESS, "X-Forwarded-For": "198.51.100.4" });
    expect(edgeAddress(headers)).toBe(ADDRESS);
    expect(edgeAddress(new Headers({ "X-Forwarded-For": "198.51.100.4" }))).toBeNull();
    expect(edgeAddress(new Headers({ "CF-Connecting-IP": "203.0.113.10, 198.51.100.4" }))).toBeNull();
  });
});
