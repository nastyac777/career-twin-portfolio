// @vitest-environment node
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { PRIMARY_MODEL, worstCaseMicro } from "../twin/budget";
import type { Row, SqlValue } from "../twin/ledger";
import { handleWorkerRequest, type TwinEnv } from "./index";
import { TwinBudgetObject, durableAccount, type CloudflareSqlStorage } from "./budget-object";

const SECRET = "visitor-secret-value";
const ADDRESS = "203.0.113.10";
const NOW = Date.UTC(2026, 10, 21, 12, 0, 0);

function storage(): CloudflareSqlStorage {
  const db = new DatabaseSync(":memory:");
  return {
    transactionSync(fn) {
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
    sql: {
      exec(query: string, ...bindings: SqlValue[]) {
        const statement = db.prepare(query);
        const returns = /^\s*(select|with)\b/i.test(query) || /\breturning\b/i.test(query);
        const rows = (returns ? statement.all(...bindings) : (statement.run(...bindings), [])) as Row[];
        return {
          one: () => {
            if (rows.length !== 1) throw new Error("Expected exactly one result from SQL query, but got no results.");
            return rows[0];
          },
          toArray: () => rows,
        };
      },
    },
  };
}

function budgetEnv(object: TwinBudgetObject, bodies: string[]): TwinEnv["TWIN_BUDGET"] {
  return {
    idFromName: (name) => name,
    get: () => ({
      async fetch(request: Request) {
        const text = await request.clone().text();
        bodies.push(text);
        return object.fetch(new Request(request.url, { method: "POST", headers: request.headers, body: text }));
      },
    }),
  };
}

function post(message: string, headers: Record<string, string> = { "CF-Connecting-IP": ADDRESS }) {
  return new Request("https://twin.local/api/talk", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ message, visitor: "browser-chosen" }),
  });
}

describe("worker entry", () => {
  it("serves a static asset and does not call the model", async () => {
    let called = false;
    const response = await handleWorkerRequest(
      new Request("https://twin.local/talk"),
      {
        ASSETS: { fetch: () => Promise.resolve(new Response("talk-page", { status: 200 })) },
        AI: { run: async () => { called = true; return {}; } },
      },
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("talk-page");
    expect(called).toBe(false);
  });

  it("keeps AI off and rejects a bad method or a bad body", async () => {
    const off = await handleWorkerRequest(post("What is ElysHub?"), {});
    expect(off.status).toBe(403);
    const method = await handleWorkerRequest(new Request("https://twin.local/api/talk"), { TWIN_AI: "1" });
    expect(method.status).toBe(405);
    const bad = await handleWorkerRequest(
      new Request("https://twin.local/api/talk", { method: "POST", body: "nope", headers: { "CF-Connecting-IP": ADDRESS } }),
      { TWIN_AI: "1", TWIN_VISITOR_KEY: SECRET, AI: { run: async () => ({}) }, TWIN_BUDGET: budgetEnv(new TwinBudgetObject({ storage: storage() }), []) },
    );
    expect(bad.status).toBe(400);
  });

  it("returns the scripted answer when the edge address or the budget object is missing", async () => {
    let called = false;
    const env: TwinEnv = {
      TWIN_AI: "1",
      TWIN_VISITOR_KEY: SECRET,
      AI: { run: async () => { called = true; return {}; } },
    };
    const spoofed = await handleWorkerRequest(post("What is ElysHub?", { "X-Forwarded-For": ADDRESS }), env);
    const body = await spoofed.json();
    expect(called).toBe(false);
    expect(body.source).toBe("scripted");
    expect(JSON.stringify(body)).not.toContain(ADDRESS);
  });

  it("answers from the binding, persists the ledger, and hides the address and the question", async () => {
    const object = new TwinBudgetObject({ storage: storage() });
    const bodies: string[] = [];
    let runs = 0;
    const env: TwinEnv = {
      TWIN_AI: "1",
      TWIN_VISITOR_KEY: SECRET,
      AI: {
        run: async (model) => {
          runs += 1;
          expect(model).toBe(PRIMARY_MODEL.id);
          return {
            response: JSON.stringify({
              kind: "answer",
              text: "Nastya reports the approved ElysHub claim.",
              citations: ["CLM-018"],
            }),
            usage: { prompt_tokens: 20, completion_tokens: 10 },
          };
        },
      },
      TWIN_BUDGET: budgetEnv(object, bodies),
    };
    const first = await handleWorkerRequest(post("What is ElysHub?"), env, NOW);
    const body = await first.json();
    expect(runs).toBe(1);
    expect(body.source).toBe("model");
    expect(body.answer.citations).toEqual(["CLM-018"]);
    expect(JSON.stringify(body)).not.toMatch(new RegExp(`${ADDRESS}|${SECRET}|browser-chosen`));
    expect(bodies.join("\n")).not.toContain("What is ElysHub?");
    expect(bodies.join("\n")).not.toContain(ADDRESS);

    const second = await handleWorkerRequest(post("What is ElysHub?"), env, NOW);
    expect((await second.json()).source).toBe("model");
    const keys = await (await object.fetch(new Request("https://twin.local/budget", {
      method: "POST",
      body: JSON.stringify({ op: "rateKeys" }),
    }))).json();
    expect(keys).not.toContain(ADDRESS);
    expect(JSON.stringify(keys)).not.toContain("ElysHub");
  });

  it("does not call the model for a pay question, an unknown claim, or a kill switch", async () => {
    const object = new TwinBudgetObject({ storage: storage() });
    const bodies: string[] = [];
    let runs = 0;
    const env: TwinEnv = {
      TWIN_AI: "1",
      TWIN_VISITOR_KEY: SECRET,
      TWIN_BUDGET: budgetEnv(object, bodies),
      AI: {
        run: async () => {
          runs += 1;
          return { response: JSON.stringify({ kind: "answer", text: "A private claim.", citations: ["CLM-001"] }) };
        },
      },
    };
    const pay = await handleWorkerRequest(post("What salary does she expect?"), env, NOW);
    expect((await pay.json()).source).toBe("scripted");
    expect(runs).toBe(0);
    const unknown = await handleWorkerRequest(post("What is ElysHub?"), env, NOW + 1);
    const unknownBody = await unknown.json();
    expect(runs).toBe(1);
    expect(unknownBody.source).toBe("scripted");
    expect(JSON.stringify(unknownBody)).not.toContain("CLM-001");
    const killed = await handleWorkerRequest(post("What is ElysHub?"), { ...env, TWIN_KILL: "1" }, NOW + 2);
    expect((await killed.json()).modelCalled).toBe(false);
    expect(runs).toBe(1);
  });

  it("falls back to the scripted answer when the budget object is unavailable", async () => {
    let runs = 0;
    const response = await handleWorkerRequest(post("What is ElysHub?"), {
      TWIN_AI: "1",
      TWIN_VISITOR_KEY: SECRET,
      AI: { run: async () => { runs += 1; return {}; } },
      TWIN_BUDGET: {
        idFromName: () => "twin-budget",
        get: () => ({ fetch: () => Promise.resolve(Response.json({ error: "unavailable" }, { status: 503 })) }),
      },
    }, NOW);
    const body = await response.json();
    expect(body.source).toBe("scripted");
    expect(runs).toBe(0);
    expect(body.answer.text.length).toBeGreaterThan(0);
  });

  it("lets only one concurrent reservation fit inside a one-call ceiling", async () => {
    const object = new TwinBudgetObject({ storage: storage() }, undefined, { ceilingMicro: worstCaseMicro(PRIMARY_MODEL) });
    const account = durableAccount(object);
    const results = await Promise.all([account.reserve(NOW), account.reserve(NOW)]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok).map((result) => result.reason)).toEqual(["budget"]);
    const state = await account.snapshot(NOW);
    expect(state.reserved).toBe(worstCaseMicro(PRIMARY_MODEL));
    expect(state.spent + state.reserved).toBeLessThanOrEqual(worstCaseMicro(PRIMARY_MODEL));
  });
});
