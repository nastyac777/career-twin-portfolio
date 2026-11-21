import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  DAILY_FREE_NEURONS,
  MONTHLY_BUDGET_MICRO_USD,
  PRIMARY_MODEL,
  PRIMARY_NEURONS,
  RATE_LIMIT,
  worstCaseMicro,
  worstCaseNeurons,
  type ModelPrice,
  type NeuronRate,
} from "./budget";

/**
 * SQLite usage ledger for the Checkpoint B1 benchmark.
 * One Durable Object owns this database in production. Locally the same class
 * runs on node:sqlite. It does not open a network connection, and it has no
 * path that continues into paid Workers AI billing.
 */

export type SqlValue = string | number | bigint | null;
export type Row = Record<string, SqlValue>;

export interface SqlPort {
  transaction<T>(fn: () => T): T;
  exec(sql: string, params?: SqlValue[]): void;
  get(sql: string, params?: SqlValue[]): Row | undefined;
  all(sql: string, params?: SqlValue[]): Row[];
  close?(): void;
}

export interface BudgetOptions {
  ceilingMicro?: number;
  dailyFreeNeurons?: number;
  price?: ModelPrice;
  neuronRate?: NeuronRate;
}

export interface BudgetSnapshot {
  spent: number;
  reserved: number;
  neuronsUsed: number;
  month: string;
  day: string;
}

export type ReserveResult =
  | { ok: true; id: number; heldMicro: number; heldNeurons: number }
  | { ok: false; reason: "budget" | "free_tier" };

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS meta (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    month TEXT NOT NULL,
    spent INTEGER NOT NULL,
    reserved INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS neurons (
    day TEXT PRIMARY KEY,
    used INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reservation (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    month TEXT NOT NULL,
    day TEXT NOT NULL,
    micro INTEGER NOT NULL,
    neurons INTEGER NOT NULL,
    open INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rate_hit (
    visitor TEXT NOT NULL,
    at_ms INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS rate_hit_lookup ON rate_hit (visitor, at_ms)`,
];

function utcMonth(now: number): string {
  const date = new Date(now);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function utcDay(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}

function visitorHash(key: string): string {
  return createHash("sha256").update(`twin-visitor:v1:${key}`).digest("hex");
}

function nodePort(db: DatabaseSync): SqlPort {
  return {
    transaction(fn) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const value = fn();
        db.exec("COMMIT");
        return value;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    exec(sql, params = []) {
      db.prepare(sql).run(...params);
    },
    get(sql, params = []) {
      return db.prepare(sql).get(...params) as Row | undefined;
    },
    all(sql, params = []) {
      return db.prepare(sql).all(...params) as Row[];
    },
    close() {
      db.close();
    },
  };
}

/** Adapts Cloudflare Durable Object SQL. Not called against a live account. */
export function cloudflarePort(storage: {
  sql: {
    exec(query: string, ...bindings: SqlValue[]): {
      one(): Record<string, SqlValue> | undefined;
      toArray(): Record<string, SqlValue>[];
    };
  };
  transactionSync<T>(fn: () => T): T;
}): SqlPort {
  return {
    transaction: (fn) => storage.transactionSync(fn),
    exec(sql, params = []) {
      storage.sql.exec(sql, ...params);
    },
    get(sql, params = []) {
      return storage.sql.exec(sql, ...params).one();
    },
    all(sql, params = []) {
      return storage.sql.exec(sql, ...params).toArray();
    },
  };
}

export class TwinBudgetDurableObject {
  private tail: Promise<void> = Promise.resolve();

  constructor(
    private readonly port: SqlPort,
    private readonly options: {
      ceilingMicro: number;
      dailyFreeNeurons: number;
      price: ModelPrice;
      neuronRate: NeuronRate;
    },
  ) {
    for (const statement of SCHEMA) this.port.exec(statement);
    this.port.transaction(() => {
      const row = this.port.get("SELECT id FROM meta WHERE id = 1");
      if (!row) this.port.exec("INSERT INTO meta (id, month, spent, reserved) VALUES (1, '1970-01', 0, 0)");
    });
  }

  static open(path: string, options: BudgetOptions = {}): TwinBudgetDurableObject {
    const ceilingMicro = options.ceilingMicro ?? MONTHLY_BUDGET_MICRO_USD;
    const dailyFreeNeurons = options.dailyFreeNeurons ?? DAILY_FREE_NEURONS;
    if (!Number.isInteger(ceilingMicro) || ceilingMicro < 0 || ceilingMicro > MONTHLY_BUDGET_MICRO_USD) {
      throw new Error("ceiling cannot exceed the approved monthly budget");
    }
    if (!Number.isInteger(dailyFreeNeurons) || dailyFreeNeurons < 0 || dailyFreeNeurons > DAILY_FREE_NEURONS) {
      throw new Error("daily free neurons cannot exceed the published allowance");
    }
    const db = new DatabaseSync(path);
    db.exec("PRAGMA busy_timeout = 5000");
    if (path !== ":memory:") db.exec("PRAGMA journal_mode = WAL");
    return new TwinBudgetDurableObject(nodePort(db), {
      ceilingMicro,
      dailyFreeNeurons,
      price: options.price ?? PRIMARY_MODEL,
      neuronRate: options.neuronRate ?? PRIMARY_NEURONS,
    });
  }

  private closed = false;

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.port.close?.();
  }

  hit(visitor: string, now: number): Promise<{ ok: boolean }> {
    return this.enqueue(() => this.hitSync(visitor, now));
  }

  reserve(now: number): Promise<ReserveResult> {
    return this.enqueue(() => this.reserveSync(now));
  }

  reconcile(id: number, actual: { micro: number; neurons: number }): Promise<void> {
    return this.enqueue(() => this.reconcileSync(id, actual));
  }

  snapshot(now = Date.now()): Promise<BudgetSnapshot> {
    return this.enqueue(() => this.snapshotSync(now));
  }

  /** Stored visitor keys are hashes. Tests use this to confirm the raw key is absent. */
  rateKeys(): Promise<string[]> {
    return this.enqueue(() => this.port.all("SELECT visitor FROM rate_hit").map((row) => String(row.visitor)));
  }

  private enqueue<T>(fn: () => T): Promise<T> {
    const run = this.tail.then(() => fn());
    this.tail = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private hitSync(visitor: string, now: number): { ok: boolean } {
    return this.port.transaction(() => {
      const id = visitorHash(visitor);
      this.port.exec("DELETE FROM rate_hit WHERE visitor = ? AND at_ms <= ?", [id, now - RATE_LIMIT.dayMs]);
      const window = this.port.get(
        "SELECT COUNT(*) AS n FROM rate_hit WHERE visitor = ? AND at_ms > ?",
        [id, now - RATE_LIMIT.windowMs],
      );
      const day = this.port.get("SELECT COUNT(*) AS n FROM rate_hit WHERE visitor = ?", [id]);
      if (Number(window?.n ?? 0) >= RATE_LIMIT.max || Number(day?.n ?? 0) >= RATE_LIMIT.dailyMax) {
        return { ok: false };
      }
      this.port.exec("INSERT INTO rate_hit (visitor, at_ms) VALUES (?, ?)", [id, now]);
      return { ok: true };
    });
  }

  private reserveSync(now: number): ReserveResult {
    const heldMicro = worstCaseMicro(this.options.price);
    const heldNeurons = worstCaseNeurons(this.options.neuronRate);
    return this.port.transaction(() => {
      const month = utcMonth(now);
      const day = utcDay(now);
      const meta = this.port.get("SELECT month FROM meta WHERE id = 1");
      if (!meta) throw new Error("ledger is not initialized");
      if (String(meta.month) !== month) {
        this.port.exec("UPDATE meta SET month = ?, spent = 0, reserved = 0 WHERE id = 1", [month]);
      }
      this.port.exec("INSERT INTO neurons (day, used) VALUES (?, 0) ON CONFLICT(day) DO NOTHING", [day]);
      const neurons = this.port.get(
        "UPDATE neurons SET used = used + ? WHERE day = ? AND used + ? <= ? RETURNING used",
        [heldNeurons, day, heldNeurons, this.options.dailyFreeNeurons],
      );
      if (!neurons) return { ok: false, reason: "free_tier" };
      const dollars = this.port.get(
        "UPDATE meta SET reserved = reserved + ? WHERE id = 1 AND spent + reserved + ? <= ? RETURNING reserved",
        [heldMicro, heldMicro, this.options.ceilingMicro],
      );
      if (!dollars) {
        this.port.exec("UPDATE neurons SET used = used - ? WHERE day = ?", [heldNeurons, day]);
        return { ok: false, reason: "budget" };
      }
      const inserted = this.port.get(
        "INSERT INTO reservation (month, day, micro, neurons, open) VALUES (?, ?, ?, ?, 1) RETURNING id",
        [month, day, heldMicro, heldNeurons],
      );
      if (!inserted) throw new Error("reservation was not recorded");
      return { ok: true, id: Number(inserted.id), heldMicro, heldNeurons };
    });
  }

  private reconcileSync(id: number, actual: { micro: number; neurons: number }): void {
    this.port.transaction(() => {
      const row = this.port.get(
        "SELECT month, day, micro, neurons, open FROM reservation WHERE id = ?",
        [id],
      );
      if (!row || Number(row.open) !== 1) throw new Error("reservation is not open");
      const micro = Number(row.micro);
      const neurons = Number(row.neurons);
      const usedMicro = Math.min(micro, Math.max(0, Math.floor(actual.micro)));
      const usedNeurons = Math.min(neurons, Math.max(0, Math.floor(actual.neurons)));
      const meta = this.port.get("SELECT month FROM meta WHERE id = 1");
      if (meta && String(meta.month) === String(row.month)) {
        const updated = this.port.get(
          "UPDATE meta SET reserved = reserved - ?, spent = spent + ? WHERE id = 1 AND reserved >= ? RETURNING spent",
          [micro, usedMicro, micro],
        );
        if (!updated) throw new Error("reservation does not match the ledger");
      }
      const neuronUpdate = this.port.get(
        "UPDATE neurons SET used = used - ? WHERE day = ? AND used >= ? RETURNING used",
        [neurons - usedNeurons, String(row.day), neurons - usedNeurons],
      );
      if (!neuronUpdate) throw new Error("neuron reservation does not match the ledger");
      this.port.exec("UPDATE reservation SET open = 0 WHERE id = ?", [id]);
    });
  }

  private snapshotSync(now: number): BudgetSnapshot {
    const meta = this.port.get("SELECT month, spent, reserved FROM meta WHERE id = 1");
    const day = utcDay(now);
    const neurons = this.port.get("SELECT used FROM neurons WHERE day = ?", [day]);
    return {
      spent: Number(meta?.spent ?? 0),
      reserved: Number(meta?.reserved ?? 0),
      neuronsUsed: Number(neurons?.used ?? 0),
      month: String(meta?.month ?? utcMonth(now)),
      day,
    };
  }
}

export function openBudget(path: string, options?: BudgetOptions): TwinBudgetDurableObject {
  return TwinBudgetDurableObject.open(path, options);
}
