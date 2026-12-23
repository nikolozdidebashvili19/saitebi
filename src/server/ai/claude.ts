import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { alertOperator } from "@/server/alerts";

/** Why an AI call produced no usable answer. Never a raw provider message. */
export type AiFailure = "ai_unavailable" | "refused" | "truncated" | "invalid_output" | "provider_error" | "timed_out" | "request_too_large";

/**
 * Time for all the AI work of one request, retries included. Shorter than the
 * routes' `maxDuration` (300 s), so a slow answer still ends in a recorded
 * failure instead of the server stopping the request halfway.
 */
export const AI_DEADLINE_MS = 270_000;

/** Far above any real website; stops a runaway prompt before it costs anything. */
const MAX_REQUEST_CHARS = 150_000;

export class AiCallError extends Error {
  constructor(
    readonly code: AiFailure,
    /** Tokens already spent by the failed call, so they are still recorded for cost tracking. */
    readonly usage: AttemptUsage | null = null,
  ) {
    super(code);
    this.name = "AiCallError";
  }
}

export interface AttemptUsage {
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
}

export interface StructuredCall<S extends z.ZodType> {
  /** Stable instructions; cached across calls. */
  system: string;
  userMessage: string;
  schema: S;
  model: string;
  effort: "low" | "medium" | "high";
  maxTokens: number;
  /** Ends the call when the request's time is up. */
  signal: AbortSignal;
}

/** `fetch` is injectable so tests can check the exact request without calling the API. */
export function createAnthropicClient(apiKey: string, options: { fetch?: typeof fetch } = {}): Anthropic {
  // Two SDK retries cover transient errors. The caller's signal limits them all together.
  return new Anthropic({ apiKey, timeout: AI_DEADLINE_MS, maxRetries: 2, fetch: options.fetch });
}

export function getAnthropicApiKey(): string | null {
  return getServerEnv().ANTHROPIC_API_KEY ?? null;
}

function usageOf(message: Anthropic.Beta.BetaMessage): AttemptUsage {
  return {
    // The model that actually answered (differs from the request after a fallback).
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
    cacheWriteTokens: message.usage.cache_creation_input_tokens ?? 0,
  };
}

/**
 * One Claude call with structured output and server-side refusal fallback.
 * The answer is validated against `schema`; failures carry the tokens spent.
 */
export async function structuredCall<S extends z.ZodType>(
  client: Anthropic,
  request: StructuredCall<S>,
): Promise<{ data: z.infer<S>; usage: AttemptUsage }> {
  if (request.system.length + request.userMessage.length > MAX_REQUEST_CHARS) {
    console.error(`AI request refused: ${request.userMessage.length} characters`);
    throw new AiCallError("request_too_large");
  }

  // `create` with a format (not `parse`) so a malformed answer still returns its usage.
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await client.beta.messages.create({
      model: request.model,
      max_tokens: request.maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      // On a policy decline the API retries on a suitable model within the same call.
      fallbacks: "default",
      system: [{ type: "text", text: request.system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: request.userMessage }],
      output_config: { effort: request.effort, format: betaZodOutputFormat(request.schema) },
    }, { signal: request.signal });
  } catch (error) {
    if (request.signal.aborted) {
      console.error("Claude API answered too slowly");
      await alertOperator("ai-slow", "The Claude API answers too slowly: AI requests are being stopped");
      throw new AiCallError("timed_out");
    }
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      console.error("Claude API credentials rejected", error.status);
      await alertOperator("ai-credentials", "The Claude API refuses the API key: AI is not working", error);
      throw new AiCallError("ai_unavailable");
    }
    if (error instanceof Anthropic.APIError) {
      console.error("Claude API error", error.status, error.message);
      await alertOperator("ai-provider", "The Claude API answered with an error", error);
      throw new AiCallError("provider_error");
    }
    throw error;
  }

  const usage = usageOf(response);
  if (response.stop_reason === "refusal") throw new AiCallError("refused", usage);
  if (response.stop_reason === "max_tokens") throw new AiCallError("truncated", usage);

  const text = response.content.find((b) => b.type === "text")?.text;
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    throw new AiCallError("invalid_output", usage);
  }
  const parsed = request.schema.safeParse(json);
  if (!parsed.success) {
    console.error("Claude output failed its schema", parsed.error.issues.slice(0, 5));
    throw new AiCallError("invalid_output", usage);
  }
  return { data: parsed.data, usage };
}
