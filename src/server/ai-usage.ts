import "server-only";
import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { estimateCostMicroUsd, type TokenUsage } from "@/lib/ai/pricing";
import type { AiOperation } from "@/lib/domain";
import { usagePeriod } from "@/lib/period";
import { AiLock } from "@/models/ai-lock";
import { AiUsage } from "@/models/ai-usage";
import { alertOperator } from "@/server/alerts";
import { ApiError } from "@/server/api";
import { isDuplicateKey } from "@/server/mongo-error";
import { getPlatformSettings } from "@/server/settings";
import { assertAiIncluded, subscribedWebsiteIds } from "@/server/subscription-access";

/**
 * An AI request older than this has died: its reservation no longer counts and
 * its website is no longer being built. Requests run for at most five minutes
 * (`maxDuration` of the routes).
 */
export const AI_REQUEST_TTL_MS = 6 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** Typical prompt size, for estimating what a request will cost before it runs. */
const EXPECTED_INPUT_TOKENS = 10_000;

const LOCK_MS = 30_000;
const LOCK_TRIES = 40;
const LOCK_RETRY_MS = 75;

/** Runs `check` for one account at a time, so parallel requests cannot all see the last free unit. */
async function withAccountLock<T>(userId: Types.ObjectId, check: () => Promise<T>): Promise<T> {
  const token = randomUUID();
  for (let attempt = 1; ; attempt++) {
    const now = Date.now();
    try {
      // Matches only a free or expired lock. While it is held, the upsert collides with the existing row.
      await AiLock.updateOne({ _id: userId, until: { $lt: new Date(now) } }, { $set: { token, until: new Date(now + LOCK_MS) } }, { upsert: true });
      break;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      if (attempt >= LOCK_TRIES) throw new ApiError("rate_limited", { reason: "ai_busy" });
      await new Promise((resolve) => setTimeout(resolve, LOCK_RETRY_MS));
    }
  }
  try {
    return await check();
  } finally {
    await AiLock.deleteOne({ _id: userId, token }).catch((error: unknown) => console.error("Could not release an AI lock", error));
  }
}

/** Usage that counts against an allowance: finished requests and those still running. Failed ones are free for the owner. */
export function countedUsage() {
  return { $or: [{ status: "succeeded" as const }, { status: "reserved" as const, createdAt: { $gt: new Date(Date.now() - AI_REQUEST_TTL_MS) } }] };
}

async function spentMicroUsd(filter: Record<string, unknown>): Promise<number> {
  const [spend] = await AiUsage.aggregate<{ total: number }>([{ $match: filter }, { $group: { _id: null, total: { $sum: "$estimatedCostMicroUsd" } } }]);
  return spend?.total ?? 0;
}

/**
 * Server-side gate for every AI request. Reserves one unit of the website's
 * monthly allowance before any tokens are spent; the reservation counts
 * against limits while the request runs and is completed afterwards.
 * Frontend counters are display only.
 */
export async function reserveAiUsage(input: {
  userId: string;
  websiteId: string;
  operation: AiOperation;
}): Promise<string> {
  const settings = await getPlatformSettings();
  const { operation } = input;
  const userId = new Types.ObjectId(input.userId);
  const websiteId = new Types.ObjectId(input.websiteId);
  const period = usagePeriod();

  await assertAiIncluded(websiteId);

  return withAccountLock(userId, async () => {
    const now = Date.now();
    const since = (ms: number) => ({ $gt: new Date(now - ms) });

    const used = await AiUsage.countDocuments({ websiteId, period, operation, ...countedUsage() });
    if (used >= settings.aiLimits[operation]) throw new ApiError("conflict", { reason: "ai_limit", limit: settings.aiLimits[operation] });

    const running = await AiUsage.countDocuments({ userId, status: "reserved", createdAt: since(AI_REQUEST_TTL_MS) });
    if (running >= settings.aiMaxConcurrentPerUser) throw new ApiError("rate_limited", { reason: "ai_busy" });

    // Requests per account across all its websites. Failed ones count here, because they cost money too.
    const [lastMinute, today, generationsToday] = await Promise.all([
      AiUsage.countDocuments({ userId, createdAt: since(MINUTE_MS) }),
      AiUsage.countDocuments({ userId, createdAt: since(DAY_MS) }),
      operation === "generation" ? AiUsage.countDocuments({ userId, operation, createdAt: since(DAY_MS) }) : 0,
    ]);
    if (lastMinute >= settings.aiMaxRequestsPerUserPerMinute) throw new ApiError("rate_limited", { reason: "ai_rate_limit" });
    if (today >= settings.aiMaxRequestsPerUserPerDay || generationsToday >= settings.aiMaxGenerationsPerUserPerDay) {
      throw new ApiError("rate_limited", { reason: "ai_daily_limit" });
    }

    // Building is free before subscribing, so endless unpaid websites must not mean endless free AI.
    const subscribed = await subscribedWebsiteIds(userId);
    if (!subscribed.some((id) => id.equals(websiteId))) {
      const free = await spentMicroUsd({ userId, period, websiteId: { $nin: subscribed } });
      if (free >= settings.aiFreeSpendCapUsd * 1_000_000) throw new ApiError("conflict", { reason: "ai_free_limit" });
    }

    // Platform-wide monthly spend cap: pauses AI for everyone rather than overspending. Zero switches AI off.
    if ((await spentMicroUsd({ period })) >= settings.aiMonthlySpendCapUsd * 1_000_000) {
      console.error(`AI monthly spend cap reached for ${period}`);
      await alertOperator("ai-spend-cap", "The monthly AI spending limit is reached: AI is paused for everyone");
      throw new ApiError("conflict", { reason: "ai_paused" });
    }

    const reservation = await AiUsage.create({
      userId,
      websiteId,
      operation,
      status: "reserved",
      period,
      model: settings.aiGenerationModel,
      // Counts against the caps while the request runs; replaced by the real cost, and kept if the request dies.
      estimatedCostMicroUsd: estimateCostMicroUsd(settings.aiGenerationModel, {
        inputTokens: EXPECTED_INPUT_TOKENS,
        outputTokens: settings.aiMaxOutputTokens,
      }),
    });
    return String(reservation._id);
  });
}

export interface UsageAttempt extends TokenUsage {
  model: string;
}

/** Closes a reservation with the real token counts of every attempt, successful or not. */
export async function completeAiUsage(
  usageId: string,
  result: { status: "succeeded" | "failed"; attempts: UsageAttempt[]; errorCode?: string },
): Promise<void> {
  const sum = (key: keyof TokenUsage) => result.attempts.reduce((n, a) => n + (a[key] ?? 0), 0);
  await AiUsage.updateOne(
    { _id: new Types.ObjectId(usageId), status: "reserved" },
    {
      $set: {
        status: result.status,
        model: result.attempts.at(-1)?.model,
        inputTokens: sum("inputTokens") + sum("cacheReadTokens") + sum("cacheWriteTokens"),
        outputTokens: sum("outputTokens"),
        estimatedCostMicroUsd: result.attempts.reduce((n, a) => n + estimateCostMicroUsd(a.model, a), 0),
        errorCode: result.errorCode,
        completedAt: new Date(),
      },
    },
  );
}

/** This month's AI edits used and allowed for a website. Display only; limits are enforced in reserveAiUsage. */
export async function getEditAllowance(websiteId: string): Promise<Record<"edit" | "major_edit", { used: number; limit: number }>> {
  const settings = await getPlatformSettings();
  const period = usagePeriod();
  const counts = await AiUsage.aggregate<{ _id: AiOperation; n: number }>([
    {
      $match: {
        websiteId: new Types.ObjectId(websiteId),
        period,
        operation: { $in: ["edit", "major_edit"] },
        ...countedUsage(),
      },
    },
    { $group: { _id: "$operation", n: { $sum: 1 } } },
  ]);
  const used = (op: AiOperation) => counts.find((c) => c._id === op)?.n ?? 0;
  return {
    edit: { used: used("edit"), limit: settings.aiLimits.edit },
    major_edit: { used: used("major_edit"), limit: settings.aiLimits.major_edit },
  };
}
