import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import type { SiteCopy } from "@/lib/site/assemble";
import {
  AiCallError,
  createAnthropicClient,
  getAnthropicApiKey,
  structuredCall,
  type AttemptUsage,
} from "@/server/ai/claude";
import { GENERATION_SYSTEM_PROMPT } from "./prompt";

/** Generation's name for a failed AI call (same class, shared with AI editing). */
export { AiCallError as CopyError, type AttemptUsage };

export interface CopyRequest {
  schema: z.ZodType;
  userMessage: string;
  model: string;
  effort: "low" | "medium" | "high";
  maxTokens: number;
  signal: AbortSignal;
}

export interface CopyResult {
  copy: SiteCopy;
  usage: AttemptUsage;
}

/** The AI step behind an interface, so tests and dev runs can substitute it. */
export interface Copywriter {
  write(request: CopyRequest): Promise<CopyResult>;
}

/** Writes website copy with Claude (structured output, refusal fallback). */
export class ClaudeCopywriter implements Copywriter {
  private readonly client: Anthropic;

  constructor(apiKey: string, options: { fetch?: typeof fetch } = {}) {
    this.client = createAnthropicClient(apiKey, options);
  }

  async write(request: CopyRequest): Promise<CopyResult> {
    const { data, usage } = await structuredCall(this.client, { ...request, system: GENERATION_SYSTEM_PROMPT });
    return { copy: data as SiteCopy, usage };
  }
}

/** The configured copywriter, or null when no API key is set. */
export function getCopywriter(): Copywriter | null {
  const key = getAnthropicApiKey();
  return key ? new ClaudeCopywriter(key) : null;
}
