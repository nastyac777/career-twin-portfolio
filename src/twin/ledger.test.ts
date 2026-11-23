// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  DAILY_FREE_NEURONS,
  MONTHLY_BUDGET_MICRO_USD,
  PRIMARY_MODEL,
  RATE_LIMIT,
  worstCaseMicro,
  worstCaseNeurons,
} from "./budget";
import { cloudflarePort, type TwinBudgetDurableObject } from "./ledger";
import { openBudget } from "./ledger-node";

const now = Date.UTC(2026, 10, 20, 12, 0, 0);
let dir = "";
let seq = 0;

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "twin-budget-"));
});

afterAll(() => {
  rmSync(dir, { recursive: true, force: true });
});

function file(): string {
  seq += 1;
  return join(dir, `${seq}.sqlite`);
}

describe("SQLite usage ledger", () => {
  const open: TwinBudgetDurableObject[] = [];

  function budget(path = file(), options?: Parameters<typeof openBudget>[1]) {
    const object = openBudget(path, options);
    open.push(object);
    return object;
  }

  afterAll(() => {
    for (const object of open) object.close();
  });

  it("reserves atomically and refuses once the monthly ceiling cannot hold another call", async () => {
    const held = worstCaseMicro(PRIMARY_MODEL);
    const object = budget(file(), { ceilingMicro: held * 2 });
    const results = await Promise.all(Array.from({ length: 20 }, () => object.reserve(now)));
    const accepted = results.filter((result) => result.ok);
    expect(accepted).toHaveLength(2);
    expect(results.filter((result) => !result.ok).every((result) => result.reason === "budget")).toBe(true);
    const state = await object.snapshot(now);
    expect(state.reserved).toBe(held * 2);
    expect(state.spent).toBe(0);
    expect(state.spent + state.reserved).toBeLessThanOrEqual(MONTHLY_BUDGET_MICRO_USD);
  });

  it("keeps the ceiling when two objects share the database", async () => {
    const path = file();
    const held = worstCaseMicro(PRIMARY_MODEL);
    const first = budget(path, { ceilingMicro: held * 2 });
    const second = budget(path, { ceilingMicro: held * 2 });
    const results = await Promise.all([
      first.reserve(now),
      second.reserve(now),
      first.reserve(now),
      second.reserve(now),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(2);
    const state = await first.snapshot(now);
    expect(state.reserved).toBe(held * 2);
  });

  it("persists spend across a reopened database and caps the actual cost at the reservation", async () => {
    const path = file();
    const object = budget(path);
    const reserved = await object.reserve(now);
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) return;
    await object.reconcile(reserved.id, { micro: 999_999_999, neurons: 1 });
    object.close();
    const reopened = budget(path);
    const state = await reopened.snapshot(now);
    expect(state.spent).toBe(reserved.heldMicro);
    expect(state.reserved).toBe(0);
    expect(state.neuronsUsed).toBe(1);
    await expect(reopened.reconcile(reserved.id, { micro: 1, neurons: 1 })).rejects.toThrow(/not open/);
  });

  it("resets the dollar ledger on the next UTC month", async () => {
    const object = budget();
    const january = Date.UTC(2026, 0, 31, 23, 0, 0);
    const reserved = await object.reserve(january);
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) return;
    await object.reconcile(reserved.id, { micro: 10, neurons: 1 });
    const february = Date.UTC(2026, 1, 1, 0, 30, 0);
    const next = await object.reserve(february);
    expect(next.ok).toBe(true);
    const state = await object.snapshot(february);
    expect(state.month).toBe("2026-02");
    expect(state.spent).toBe(0);
    expect(state.reserved).toBe(worstCaseMicro(PRIMARY_MODEL));
  });

  it("keeps an open reservation inside the ceiling across a UTC month boundary", async () => {
    const held = worstCaseMicro(PRIMARY_MODEL);
    const neurons = worstCaseNeurons();
    const object = budget(file(), { ceilingMicro: held * 2 });
    const january = Date.UTC(2026, 0, 31, 23, 0, 0);
    const february = Date.UTC(2026, 1, 1, 0, 30, 0);
    const first = await object.reserve(january);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = await object.reserve(february);
    expect(second.ok).toBe(true);
    const mid = await object.snapshot(february);
    expect(mid.month).toBe("2026-02");
    expect(mid.spent).toBe(0);
    expect(mid.reserved).toBe(held * 2);
    expect(await object.reserve(february)).toEqual({ ok: false, reason: "budget" });
    await object.reconcile(first.id, { micro: 10, neurons: 1 });
    const after = await object.snapshot(february);
    expect(after.spent).toBe(10);
    expect(after.reserved).toBe(held);
    expect(after.neuronsUsed).toBe(neurons);
    expect(after.spent + after.reserved).toBeLessThanOrEqual(held * 2);
  });

  it("accepts only the reservations that still fit when calls cross the month together", async () => {
    const held = worstCaseMicro(PRIMARY_MODEL);
    const object = budget(file(), { ceilingMicro: held * 2 });
    const january = Date.UTC(2026, 0, 31, 23, 59, 0);
    const february = Date.UTC(2026, 1, 1, 0, 0, 1);
    const open = await object.reserve(january);
    expect(open.ok).toBe(true);
    const results = await Promise.all([object.reserve(february), object.reserve(february)]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok).map((result) => result.reason)).toEqual(["budget"]);
    const state = await object.snapshot(february);
    expect(state.month).toBe("2026-02");
    expect(state.spent).toBe(0);
    expect(state.reserved).toBe(held * 2);
    expect(state.spent + state.reserved).toBeLessThanOrEqual(held * 2);
  });

  it("leaves the reservation open when reconciliation does not match the ledger", async () => {
    const path = file();
    const object = budget(path);
    const reserved = await object.reserve(now);
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) return;
    await expect(object.reconcile(reserved.id + 100, { micro: 1, neurons: 1 })).rejects.toThrow(/not open/);
    expect((await object.snapshot(now)).reserved).toBe(reserved.heldMicro);
    object.close();
    const db = new DatabaseSync(path);
    db.prepare("UPDATE meta SET reserved = 0 WHERE id = 1").run();
    db.close();
    const reopened = budget(path);
    await expect(reopened.reconcile(reserved.id, { micro: 1, neurons: 1 })).rejects.toThrow(/does not match/);
    const state = await reopened.snapshot(now);
    expect(state.spent).toBe(0);
    expect(state.reserved).toBe(0);
    await expect(reopened.reconcile(reserved.id, { micro: 1, neurons: 1 })).rejects.toThrow(/does not match/);
  });

  it("stops model reservations when the daily free neurons cannot hold the worst case", async () => {
    const held = worstCaseNeurons();
    const object = budget(file(), { dailyFreeNeurons: held * 2 });
    const first = await object.reserve(now);
    const second = await object.reserve(now);
    const third = await object.reserve(now);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(third).toEqual({ ok: false, reason: "free_tier" });
    const state = await object.snapshot(now);
    expect(state.neuronsUsed).toBe(held * 2);
    expect(state.neuronsUsed).toBeLessThanOrEqual(DAILY_FREE_NEURONS);
    expect(state.spent).toBe(0);
  });

  it("releases unused neurons after a cheaper call so a later call can still fit", async () => {
    const held = worstCaseNeurons();
    const object = budget(file(), { dailyFreeNeurons: held + 10 });
    const reserved = await object.reserve(now);
    expect(reserved.ok).toBe(true);
    if (!reserved.ok) return;
    await object.reconcile(reserved.id, { micro: 10, neurons: 1 });
    const again = await object.reserve(now);
    expect(again.ok).toBe(true);
    const state = await object.snapshot(now);
    expect(state.neuronsUsed).toBe(1 + held);
  });

  it("stores a hash instead of the visitor key and enforces both rate boundaries", async () => {
    const path = file();
    const object = budget(path);
    const secret = "visitor-secret-value";
    for (let i = 0; i < RATE_LIMIT.max; i += 1) {
      expect((await object.hit(secret, now + i)).ok).toBe(true);
    }
    expect((await object.hit(secret, now + RATE_LIMIT.max)).ok).toBe(false);
    expect((await object.hit("someone-else", now + RATE_LIMIT.max)).ok).toBe(true);
    expect((await object.hit(secret, now + RATE_LIMIT.windowMs)).ok).toBe(true);
    const keys = await object.rateKeys();
    expect(keys.length).toBeGreaterThan(0);
    expect(keys).not.toContain(secret);
    expect(keys.every((key) => key.length === 64 && !key.includes("@"))).toBe(true);

    object.close();
    const reopened = budget(path);
    expect((await reopened.hit(secret, now + RATE_LIMIT.max)).ok).toBe(false);

    const fresh = budget();
    for (let i = 0; i < RATE_LIMIT.dailyMax; i += 1) {
      expect((await fresh.hit(secret, now + i * RATE_LIMIT.windowMs)).ok).toBe(true);
    }
    const blocked = now + RATE_LIMIT.dailyMax * RATE_LIMIT.windowMs;
    expect((await fresh.hit(secret, blocked)).ok).toBe(false);
    expect((await fresh.hit(secret, blocked + RATE_LIMIT.dayMs)).ok).toBe(true);
  });

  it("refuses a ceiling above the approved five dollars", () => {
    expect(() => budget(file(), { ceilingMicro: MONTHLY_BUDGET_MICRO_USD + 1 })).toThrow(/approved monthly budget/);
  });

  it("adapts a Durable Object SQL binding without opening a network connection", () => {
    const calls: string[] = [];
    const port = cloudflarePort({
      transactionSync: (fn) => fn(),
      sql: {
        exec(query: string) {
          calls.push(query);
          return { one: () => undefined, toArray: () => [] };
        },
      },
    });
    port.transaction(() => port.get("SELECT 1"));
    expect(calls).toEqual(["SELECT 1"]);
  });
});
