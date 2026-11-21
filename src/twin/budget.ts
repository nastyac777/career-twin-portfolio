/**
 * Server-side spend guard for the Checkpoint B1 benchmark.
 * Approved by the owner on 20 Nov 2026 for that benchmark, not as the permanent
 * production model. Prices and neuron rates are the Cloudflare Workers AI figures
 * published that day:
 * https://developers.cloudflare.com/workers-ai/platform/pricing/
 * Amounts are integer micro-USD (one million = one US dollar) so the ledger cannot drift.
 * Paid overage is not enabled. No call is made from this module.
 */

export interface ModelPrice {
  id: string;
  /** Micro-USD per one million input tokens. */
  inputMicroPerMillion: number;
  /** Micro-USD per one million output tokens. */
  outputMicroPerMillion: number;
}

/** Primary benchmark model. JSON mode is documented, and the model page states zero data retention. */
export const PRIMARY_MODEL: ModelPrice = {
  id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  inputMicroPerMillion: 293_000,
  outputMicroPerMillion: 2_253_000,
};

/** Approved alternative for the same benchmark. Same JSON-mode list, cheaper output, smaller model. */
export const ALTERNATIVE_MODEL: ModelPrice = {
  id: "@cf/meta/llama-3.1-8b-instruct",
  inputMicroPerMillion: 282_000,
  outputMicroPerMillion: 827_000,
};

export const MONTHLY_BUDGET_MICRO_USD = 5_000_000;
export const MAX_INPUT_TOKENS = 2_500;
export const MAX_OUTPUT_TOKENS = 400;
export const MAX_QUESTION_CHARS = 500;

/** Neurons per million tokens for the primary model, from the same pricing page. */
export interface NeuronRate {
  inputPerMillion: number;
  outputPerMillion: number;
}

export const PRIMARY_NEURONS: NeuronRate = {
  inputPerMillion: 26_668,
  outputPerMillion: 204_805,
};

/** Published daily Workers AI allowance. The free plan stops when this is used. */
export const DAILY_FREE_NEURONS = 10_000;

/** Approved: do not continue into paid billing when the daily free allowance is exhausted. */
export const PAID_OVERAGE = false;

export function neuronsFor(rate: NeuronRate, inputTokens: number, outputTokens: number): number {
  const input = Math.min(MAX_INPUT_TOKENS, Math.max(0, Math.floor(inputTokens)));
  const output = Math.min(MAX_OUTPUT_TOKENS, Math.max(0, Math.floor(outputTokens)));
  return Math.ceil((input * rate.inputPerMillion + output * rate.outputPerMillion) / 1_000_000);
}

export function worstCaseNeurons(rate: NeuronRate = PRIMARY_NEURONS): number {
  return neuronsFor(rate, MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS);
}

export const RATE_LIMIT = {
  max: 10,
  windowMs: 10 * 60 * 1000,
  dailyMax: 40,
  dayMs: 24 * 60 * 60 * 1000,
} as const;

export interface Ledger {
  spent: number;
  reserved: number;
}

export const EMPTY_LEDGER: Ledger = { spent: 0, reserved: 0 };

export function worstCaseMicro(price: ModelPrice): number {
  return costMicro(price, MAX_INPUT_TOKENS, MAX_OUTPUT_TOKENS);
}

export function costMicro(price: ModelPrice, inputTokens: number, outputTokens: number): number {
  const input = Math.min(MAX_INPUT_TOKENS, Math.max(0, Math.floor(inputTokens)));
  const output = Math.min(MAX_OUTPUT_TOKENS, Math.max(0, Math.floor(outputTokens)));
  return Math.ceil((input * price.inputMicroPerMillion + output * price.outputMicroPerMillion) / 1_000_000);
}

export function reserve(
  ledger: Ledger,
  amount: number,
  ceiling = MONTHLY_BUDGET_MICRO_USD,
): { ok: true; ledger: Ledger } | { ok: false; reason: "budget" } {
  if (!Number.isInteger(amount) || amount < 0) throw new Error("reserve amount must be a non-negative integer");
  if (ledger.spent + ledger.reserved + amount > ceiling) return { ok: false, reason: "budget" };
  return { ok: true, ledger: { spent: ledger.spent, reserved: ledger.reserved + amount } };
}

/** Replace a reservation with the actual cost. Actual spend cannot exceed what was reserved. */
export function reconcile(ledger: Ledger, reserved: number, actual: number): Ledger {
  if (!Number.isInteger(reserved) || reserved < 0 || reserved > ledger.reserved) {
    throw new Error("reconcile reservation does not match the ledger");
  }
  const used = Math.min(reserved, Math.max(0, Math.floor(actual)));
  return { spent: ledger.spent + used, reserved: ledger.reserved - reserved };
}

export function checkRate(now: number, hits: number[]): { ok: boolean; hits: number[] } {
  const kept = hits.filter((t) => now - t < RATE_LIMIT.dayMs);
  const inWindow = kept.filter((t) => now - t < RATE_LIMIT.windowMs);
  if (inWindow.length >= RATE_LIMIT.max || kept.length >= RATE_LIMIT.dailyMax) {
    return { ok: false, hits: kept };
  }
  return { ok: true, hits: [...kept, now] };
}
