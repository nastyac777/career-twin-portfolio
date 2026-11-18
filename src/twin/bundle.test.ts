import { describe, expect, it } from "vitest";
import fixture from "../content/fixture-bundle.json";
import { BundleError, isSafeCitationUrl, parseBundle } from "./bundle-schema";
import { canonicalClaimsJson, computeContentHash, verifyBundle } from "./bundle-verify";
import type { Claim } from "./types";

// Requirements: plan 4.11 (bundle contract), REQ-PUB-016, REQ-PUB-018, REQ-SEC-003.

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const claim = (over: Partial<Claim> = {}): Claim => ({
  id: "CLM-001",
  text: "Synthetic wording.",
  evidence_status: "owner-reported",
  confidence: "medium",
  citation: null,
  ...over,
});
/** Re-seal a mutated bundle so only the rule under test fails. */
function sealed(mutate: (b: any) => void) {
  const b = clone(fixture) as any;
  mutate(b);
  b.content_hash = computeContentHash(b.claims);
  b.bundle_version = "b1-" + b.content_hash.slice(0, 12);
  return b;
}
function codesOf(fn: () => unknown): string[] {
  try {
    fn();
  } catch (e) {
    if (e instanceof BundleError) return e.codes;
    throw e;
  }
  return [];
}

describe("canonical claims JSON and content hash", () => {
  it("sorts keys, uses compact separators, and keeps unicode unescaped", () => {
    const json = canonicalClaimsJson([claim({ text: "Café \"quoted\" – ok" })]);
    expect(json).toBe(
      '[{"citation":null,"confidence":"medium","evidence_status":"owner-reported","id":"CLM-001","text":"Café \\"quoted\\" – ok"}]',
    );
  });

  it("is a sha256 hex digest and matches the independently computed (Python) golden value", () => {
    const hash = computeContentHash([claim()]);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    // Python: sha256(json.dumps([...], sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()).hexdigest()
    expect(hash).toBe("6c6004c62693d36480e71f485dc885f7635d7a73fe2b6eb65e66144cdcbfa331");
  });

  it("the fixture hash equals the independently computed (Python) value", () => {
    expect((fixture as { content_hash: string }).content_hash).toBe(
      "a8e141fa7849f8b88ea1165bb6303e26bd4e61d8f144a20be188084268735a09",
    );
  });

  it("is identical for identical content and changes when any wording changes", () => {
    const a = computeContentHash([claim()]);
    expect(computeContentHash([claim()])).toBe(a);
    expect(computeContentHash([claim({ text: "Synthetic wording!" })])).not.toBe(a);
  });
});

describe("fixture bundle", () => {
  it("verifies, is marked fixture, and uses synthetic public IDs", () => {
    const b = verifyBundle(sealed(() => {}));
    expect(b.source).toBe("fixture");
    expect(b.claims.every((c) => /^CLM-9\d\d$/.test(c.id))).toBe(true);
  });

  it("the committed fixture file verifies as shipped (hash and version are correct)", () => {
    expect(() => verifyBundle(clone(fixture))).not.toThrow();
    const b = verifyBundle(clone(fixture));
    expect(b.bundle_version).toBe("b1-" + b.content_hash.slice(0, 12));
  });

  it("covers the evidence states the UI must show", () => {
    const b = verifyBundle(clone(fixture));
    const has = (f: (c: Claim) => boolean) => b.claims.some(f);
    expect(has((c) => c.evidence_status === "verified" && c.citation !== null)).toBe(true);
    expect(has((c) => c.evidence_status === "owner-reported" && c.citation === null)).toBe(true);
    expect(has((c) => c.confidence === "low")).toBe(true);
    expect(has((c) => c.citation !== null)).toBe(true);
  });

  it("every claim is labeled synthetic", () => {
    const b = verifyBundle(clone(fixture));
    expect(b.claims.every((c) => c.text.startsWith("[Synthetic]"))).toBe(true);
  });
});

describe("schema: allowlist and vocabulary", () => {
  it("rejects an unknown top-level key", () => {
    expect(codesOf(() => parseBundle(sealed((b) => (b.generated_at = "2026-11-16"))))).toContain(
      "schema",
    );
  });

  it.each(["topic", "source_record_ids", "review_note", "approved_by", "fingerprint", "row"])(
    "rejects the private field %s on a claim",
    (key) => {
      const b = sealed((x) => (x.claims[0][key] = "x"));
      expect(codesOf(() => parseBundle(b))).toContain("schema");
    },
  );

  it("rejects wrong schema_version", () => {
    expect(codesOf(() => parseBundle(sealed((b) => (b.schema_version = 2))))).toContain("schema");
  });

  it.each([
    ["id", "clm-001"],
    ["id", "CLM-1"],
    ["id", "SRC-001"],
    ["evidence_status", "OWNER-REPORTED"],
    ["evidence_status", "unresolved"],
    ["confidence", "HIGH"],
    ["confidence", "certain"],
    ["text", "   "],
  ])("rejects %s = %j", (field, value) => {
    const b = sealed((x) => (x.claims[0][field] = value));
    expect(codesOf(() => parseBundle(b))).toContain("schema");
  });

  it("rejects a missing citation key (must be explicit null or an object)", () => {
    const b = sealed((x) => delete x.claims[0].citation);
    expect(codesOf(() => parseBundle(b))).toContain("schema");
  });

  it("rejects a citation object with extra keys", () => {
    const b = sealed((x) => (x.claims[1].citation = { url: "https://example.test/a", title: "t" }));
    expect(codesOf(() => parseBundle(b))).toContain("schema");
  });
});

describe("safe-citation rule (plan 4.11)", () => {
  it.each([
    "https://example.test/case-study",
    "https://www.linkedin.com/in/someone/",
    "https://example.test/a?b=c#d",
  ])("accepts %s", (u) => expect(isSafeCitationUrl(u)).toBe(true));

  it.each([
    ["http scheme", "http://example.test/a"],
    ["javascript scheme", "javascript:alert(1)"],
    ["credentials", "https://user:pass@example.test/a"],
    ["username only", "https://user@example.test/a"],
    ["whitespace", "https://example.test/a b"],
    ["empty", ""],
    ["localhost", "https://localhost/a"],
    ["ipv4 literal", "https://192.168.1.10/a"],
    ["ipv6 literal", "https://[::1]/a"],
    [".local name", "https://printer.local/a"],
    ["drive host", "https://drive.google.com/file/d/abc/view"],
    ["docs host", "https://docs.google.com/document/d/abc"],
    ["sheets host", "https://sheets.google.com/x"],
    ["googleusercontent", "https://lh3.googleusercontent.com/abc"],
    ["googleusercontent bare", "https://googleusercontent.com/abc"],
    ["too long", "https://example.test/" + "a".repeat(2100)],
    ["not a url", "not a url"],
  ])("rejects %s", (_name, u) => expect(isSafeCitationUrl(u)).toBe(false));

  it("parseBundle reports the rule code for an unsafe citation, never the URL", () => {
    const b = sealed((x) => (x.claims[1].citation = { url: "https://docs.google.com/document/d/secret" }));
    let message = "";
    try {
      parseBundle(b);
    } catch (e) {
      message = String((e as Error).message);
      expect((e as BundleError).codes).toContain("citation");
    }
    expect(message).not.toContain("secret");
    expect(message).not.toContain("docs.google.com");
  });
});

describe("verifyBundle: integrity and release rules", () => {
  it("rejects duplicate IDs", () => {
    const b = sealed((x) => (x.claims[1].id = x.claims[0].id));
    expect(codesOf(() => verifyBundle(b))).toContain("duplicate_id");
  });

  it("rejects claims that are not sorted by id (determinism)", () => {
    const b = sealed((x) => x.claims.reverse());
    expect(codesOf(() => verifyBundle(b))).toContain("order");
  });

  it("rejects an empty claim list (zero eligible claims blocks)", () => {
    const b = sealed((x) => (x.claims = []));
    expect(codesOf(() => verifyBundle(b))).toContain("empty");
  });

  it("rejects a tampered claim text (hash mismatch)", () => {
    const b = clone(fixture) as any;
    b.claims[0].text = "[Synthetic] Tampered after hashing.";
    expect(codesOf(() => verifyBundle(b))).toContain("hash");
  });

  it("rejects a wrong bundle_version even when the hash is right", () => {
    const b = sealed(() => {});
    b.bundle_version = "b1-aaaaaaaaaaaa";
    expect(codesOf(() => verifyBundle(b))).toContain("version");
  });

  it("a release build refuses a fixture bundle (REQ-PUB-016) and accepts a registry bundle", () => {
    expect(codesOf(() => verifyBundle(sealed(() => {}), { release: true }))).toContain(
      "fixture_in_release",
    );
    const registry = sealed((x) => (x.source = "registry"));
    expect(() => verifyBundle(registry, { release: true })).not.toThrow();
  });

  it("ignores the shipped order of keys: identical content gives an identical hash", () => {
    const a = sealed(() => {});
    const reordered = { claims: a.claims, source: a.source, content_hash: a.content_hash, bundle_version: a.bundle_version, schema_version: 1 };
    expect(verifyBundle(reordered).content_hash).toBe(a.content_hash);
  });
});
