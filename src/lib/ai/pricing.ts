/**
 * Anthropic list prices in USD per million tokens, for cost estimates only
 * (the invoice is the source of truth). Update when prices change.
 */
const PRICES: Record<string, { input: number; output: number; cacheRead: number; cacheWrite: number }> = {
  "claude-opus-5-5": { input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
  "claude-opus-4-8": { input: 5, output: 25, cacheRead: 0.5, cacheWrite: 6.25 },
};

/** Models an admin may choose. Both accept the options this app sends. */
export const AI_MODELS = ["claude-opus-5-5", "claude-sonnet-5-5"] as const;

/** Used for models missing above, so unknown models are never estimated as free. */
const FALLBACK = { input: 10, output: 50, cacheRead: 1, cacheWrite: 12.5 };

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
}

/** Estimated cost in millionths of a dollar (integer, no float drift in sums). */
export function estimateCostMicroUsd(model: string, usage: TokenUsage): number {
  const p = PRICES[model] ?? FALLBACK;
  // Price per million tokens equals micro-dollars per token.
  return Math.ceil(
    usage.inputTokens * p.input +
      usage.outputTokens * p.output +
      (usage.cacheReadTokens ?? 0) * p.cacheRead +
      (usage.cacheWriteTokens ?? 0) * p.cacheWrite,
  );
}
