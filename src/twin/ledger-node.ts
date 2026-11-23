import { DatabaseSync } from "node:sqlite";
import { openLedger, type BudgetOptions, type Row, type SqlPort, type SqlValue, type TwinBudgetDurableObject } from "./ledger";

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
      db.prepare(sql).run(...(params as SqlValue[]));
    },
    get(sql, params = []) {
      return db.prepare(sql).get(...(params as SqlValue[])) as Row | undefined;
    },
    all(sql, params = []) {
      return db.prepare(sql).all(...(params as SqlValue[])) as Row[];
    },
    close() {
      db.close();
    },
  };
}

/** Local SQLite ledger. The Worker uses Durable Object SQL instead of this file. */
export function openBudget(path: string, options?: BudgetOptions): TwinBudgetDurableObject {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA busy_timeout = 5000");
  if (path !== ":memory:") db.exec("PRAGMA journal_mode = WAL");
  return openLedger(nodePort(db), options);
}
