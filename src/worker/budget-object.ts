import {
  cloudflarePort,
  openLedger,
  type BudgetOptions,
  type ReserveResult,
  type SqlValue,
  type TwinBudgetDurableObject,
} from "../twin/ledger";
import type { BudgetAccount } from "../twin/worker";

export interface CloudflareSqlStorage {
  sql: {
    exec(query: string, ...bindings: SqlValue[]): {
      one(): Record<string, SqlValue> | undefined;
      toArray(): Record<string, SqlValue>[];
    };
  };
  transactionSync<T>(fn: () => T): T;
}

type BudgetOp =
  | { op: "hit"; visitor: string; now: number }
  | { op: "reserve"; now: number }
  | { op: "reconcile"; id: number; micro: number; neurons: number }
  | { op: "snapshot"; now: number }
  | { op: "rateKeys" };

/**
 * One SQLite-backed Durable Object for the whole preview. It stores counters and hashed
 * visitor keys, never the question text. Storage errors reject the request so the Worker
 * can answer from the scripted agent instead.
 */
export class TwinBudgetObject {
  private readonly ledger: TwinBudgetDurableObject;

  constructor(ctx: { storage: CloudflareSqlStorage }, _env?: unknown, options?: BudgetOptions) {
    this.ledger = openLedger(cloudflarePort(ctx.storage), options);
  }

  fetch(request: Request): Promise<Response> {
    return budgetFetch(this.ledger, request);
  }
}

export async function budgetFetch(ledger: TwinBudgetDurableObject, request: Request): Promise<Response> {
  if (request.method !== "POST") return Response.json({ error: "method" }, { status: 405 });
  let body: BudgetOp;
  try {
    body = (await request.json()) as BudgetOp;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }
  try {
    if (body.op === "hit") return Response.json(await ledger.hit(body.visitor, body.now));
    if (body.op === "reserve") return Response.json(await ledger.reserve(body.now));
    if (body.op === "reconcile") {
      await ledger.reconcile(body.id, { micro: body.micro, neurons: body.neurons });
      return Response.json({ ok: true });
    }
    if (body.op === "snapshot") return Response.json(await ledger.snapshot(body.now));
    if (body.op === "rateKeys") return Response.json(await ledger.rateKeys());
    return Response.json({ error: "method" }, { status: 400 });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}

async function call<T>(stub: { fetch(request: Request): Promise<Response> }, body: BudgetOp): Promise<T> {
  const response = await stub.fetch(
    new Request("https://twin.local/budget", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  if (!response.ok) throw new Error("budget_unavailable");
  return response.json() as Promise<T>;
}

/** BudgetAccount over the Durable Object. A storage failure throws, and the Worker catches it. */
export function durableAccount(stub: { fetch(request: Request): Promise<Response> }): BudgetAccount {
  return {
    hit: (visitor, now) => call(stub, { op: "hit", visitor, now }),
    reserve: (now) => call<ReserveResult>(stub, { op: "reserve", now }),
    reconcile: async (id, actual) => {
      await call(stub, { op: "reconcile", id, micro: actual.micro, neurons: actual.neurons });
    },
    snapshot: (now = Date.now()) => call(stub, { op: "snapshot", now }),
  };
}
