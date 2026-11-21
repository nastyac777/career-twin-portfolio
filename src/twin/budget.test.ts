import { describe, expect, it } from "vitest";
import {
  ALTERNATIVE_MODEL,
  EMPTY_LEDGER,
  MONTHLY_BUDGET_MICRO_USD,
  DAILY_FREE_NEURONS,
  PAID_OVERAGE,
  PRIMARY_MODEL,
  RATE_LIMIT,
  checkRate,
  costMicro,
  reconcile,
  reserve,
  worstCaseMicro,
  worstCaseNeurons,
} from "./budget";

describe("monthly inference budget", () => {
  it("keeps the ceiling at five dollars and reserves the worst case before a call", () => {
    expect(MONTHLY_BUDGET_MICRO_USD).toBe(5_000_000);
    const hold = worstCaseMicro(PRIMARY_MODEL);
    expect(hold).toBeGreaterThan(0);
    expect(hold).toBeLessThan(MONTHLY_BUDGET_MICRO_USD);
    const first = reserve(EMPTY_LEDGER, hold);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.ledger.reserved).toBe(hold);
    expect(first.ledger.spent).toBe(0);
  });

  it("refuses a reservation that would pass the ceiling, including one already in flight", () => {
    const hold = worstCaseMicro(PRIMARY_MODEL);
    let ledger = EMPTY_LEDGER;
    let accepted = 0;
    for (;;) {
      const next = reserve(ledger, hold);
      if (!next.ok) break;
      ledger = next.ledger;
      accepted += 1;
      expect(accepted).toBeLessThan(20_000);
    }
    expect(ledger.spent + ledger.reserved).toBeLessThanOrEqual(MONTHLY_BUDGET_MICRO_USD);
    expect(reserve(ledger, hold).ok).toBe(false);
    expect(accepted).toBe(Math.floor(MONTHLY_BUDGET_MICRO_USD / hold));
  });

  it("returns unused reservation when the actual cost is lower", () => {
    const hold = worstCaseMicro(PRIMARY_MODEL);
    const reserved = reserve(EMPTY_LEDGER, hold);
    if (!reserved.ok) throw new Error("expected reserve");
    const actual = costMicro(PRIMARY_MODEL, 1800, 220);
    expect(actual).toBeLessThan(hold);
    const done = reconcile(reserved.ledger, hold, actual);
    expect(done.reserved).toBe(0);
    expect(done.spent).toBe(actual);
    expect(reserve(done, hold).ok).toBe(true);
  });

  it("does not let a reported cost exceed the reservation", () => {
    const reserved = reserve(EMPTY_LEDGER, 100);
    if (!reserved.ok) throw new Error("expected reserve");
    expect(reconcile(reserved.ledger, 100, 500).spent).toBe(100);
  });

  it("stops at the published daily free neurons and does not enable paid overage", () => {
    expect(PAID_OVERAGE).toBe(false);
    expect(worstCaseNeurons()).toBeGreaterThan(0);
    expect(worstCaseNeurons()).toBeLessThan(DAILY_FREE_NEURONS);
    const calls = Math.floor(DAILY_FREE_NEURONS / worstCaseNeurons());
    expect(calls * worstCaseNeurons()).toBeLessThanOrEqual(DAILY_FREE_NEURONS);
    expect((calls + 1) * worstCaseNeurons()).toBeGreaterThan(DAILY_FREE_NEURONS);
  });

  it("prices the alternative model below the primary output rate", () => {
    expect(ALTERNATIVE_MODEL.outputMicroPerMillion).toBeLessThan(PRIMARY_MODEL.outputMicroPerMillion);
    expect(worstCaseMicro(ALTERNATIVE_MODEL)).toBeLessThan(worstCaseMicro(PRIMARY_MODEL));
  });
});

describe("request caps", () => {
  it("allows ten requests in the window and refuses the eleventh", () => {
    let hits: number[] = [];
    const start = 1_000_000;
    for (let i = 0; i < RATE_LIMIT.max; i += 1) {
      const next = checkRate(start + i, hits);
      expect(next.ok).toBe(true);
      hits = next.hits;
    }
    expect(checkRate(start + RATE_LIMIT.max, hits).ok).toBe(false);
  });

  it("allows another request after the short window, and stops at the daily cap", () => {
    const start = 1_000_000;
    let hits: number[] = [];
    for (let i = 0; i < RATE_LIMIT.max; i += 1) hits = checkRate(start, hits).hits;
    const later = checkRate(start + RATE_LIMIT.windowMs, hits);
    expect(later.ok).toBe(true);
    hits = [];
    for (let i = 0; i < RATE_LIMIT.dailyMax; i += 1) {
      hits = checkRate(start + i * RATE_LIMIT.windowMs, hits).hits;
    }
    expect(checkRate(start + RATE_LIMIT.dailyMax * RATE_LIMIT.windowMs, hits).ok).toBe(false);
  });
});
