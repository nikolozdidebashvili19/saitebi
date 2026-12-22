import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AiOperation } from "@/lib/domain";
import { usagePeriod } from "@/lib/period";
import { AiLock } from "@/models/ai-lock";
import { AiUsage } from "@/models/ai-usage";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings, type PlatformSettingsValues } from "@/models/platform-settings";
import { Subscription } from "@/models/subscription";
import { setupTestDatabase } from "@/test/mongo";
import { completeAiUsage, getEditAllowance, reserveAiUsage } from "./ai-usage";

setupTestDatabase();

const MINUTE = 60_000;
const newId = () => String(new Types.ObjectId());
let userId: string;
let websiteId: string;
beforeEach(() => {
  userId = newId();
  websiteId = newId();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const settings = (changes: Partial<PlatformSettingsValues>) => PlatformSettings.create({ ...DEFAULT_PLATFORM_SETTINGS, ...changes });
const reserve = (operation: AiOperation = "edit", site = websiteId) => reserveAiUsage({ userId, websiteId: site, operation });
const reason = (value: string) => ({ details: { reason: value } });
/** An earlier request, `minutesAgo` minutes old. */
const past = (minutesAgo: number, more: object = {}) =>
  AiUsage.collection.insertOne({
    userId: new Types.ObjectId(userId), websiteId: new Types.ObjectId(websiteId), operation: "edit", status: "succeeded", period: usagePeriod(),
    estimatedCostMicroUsd: 0, createdAt: new Date(Date.now() - minutesAgo * MINUTE), ...more,
  });

describe("allowance", () => {
  it("cannot be exceeded by parallel requests", async () => {
    await settings({ aiLimits: { generation: 1, edit: 3, major_edit: 5 }, aiMaxConcurrentPerUser: 100, aiMaxRequestsPerUserPerMinute: 100 });
    const results = await Promise.allSettled(Array.from({ length: 12 }, () => reserve()));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    for (const r of results) if (r.status === "rejected") expect(r.reason).toMatchObject(reason("ai_limit"));
    expect(await AiUsage.countDocuments({ websiteId })).toBe(3);
    expect(await AiLock.countDocuments()).toBe(0);
  });

  it("limits parallel requests per account, across websites", async () => {
    const results = await Promise.allSettled(Array.from({ length: 5 }, () => reserve("edit", newId())));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(2);
  });

  it("gives back units of failed and crashed requests", async () => {
    await settings({ aiLimits: { generation: 1, edit: 1, major_edit: 5 } });
    await completeAiUsage(await reserve(), { status: "failed", attempts: [] });
    const id = await reserve();
    expect((await getEditAllowance(websiteId)).edit.used).toBe(1);
    await expect(reserve()).rejects.toMatchObject(reason("ai_limit"));
    await AiUsage.collection.updateOne({ _id: new Types.ObjectId(id) }, { $set: { createdAt: new Date(Date.now() - 11 * MINUTE) } });
    expect((await getEditAllowance(websiteId)).edit.used).toBe(0);
    await expect(reserve()).resolves.toBeTruthy();
  });

  it("takes over the lock of a crashed server", async () => {
    await AiLock.create({ _id: userId, token: "dead", until: new Date(Date.now() - 1) });
    await expect(reserve()).resolves.toBeTruthy();
  });
});

describe("request limits", () => {
  it("slows down an account, counting failed requests", async () => {
    await settings({ aiMaxRequestsPerUserPerMinute: 2 });
    await past(0.2, { status: "failed" });
    await past(0.5, { status: "failed", websiteId: new Types.ObjectId() });
    await expect(reserve()).rejects.toMatchObject({ code: "rate_limited", ...reason("ai_rate_limit") });
  });

  it("stops an account for the day", async () => {
    await settings({ aiMaxRequestsPerUserPerDay: 2 });
    await past(23 * 60, { status: "failed" });
    await past(5, { status: "failed" });
    await expect(reserve()).rejects.toMatchObject(reason("ai_daily_limit"));
    await AiUsage.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 25 * 60 * MINUTE) } });
    await expect(reserve()).resolves.toBeTruthy();
  });
});

describe("spending", () => {
  it("caps free AI per account across unpaid websites, but not for a subscribed one", async () => {
    await past(60, { websiteId: new Types.ObjectId(), estimatedCostMicroUsd: 5_000_000 });
    await expect(reserve()).rejects.toMatchObject(reason("ai_free_limit"));
    await Subscription.create({ userId, websiteId, provider: "test", status: "active", priceMinor: 5000 });
    await expect(reserve()).resolves.toBeTruthy();
  });

  it("does not count a subscribed website's cost as free use", async () => {
    await past(60, { estimatedCostMicroUsd: 50_000_000 });
    await Subscription.create({ userId, websiteId, provider: "test", status: "active", priceMinor: 5000 });
    await expect(reserve("edit", newId())).resolves.toBeTruthy();
  });

  it("counts running requests against the platform cap, and zero switches AI off", async () => {
    const row = await settings({ aiMonthlySpendCapUsd: 0.3 });
    const id = await reserve();
    expect((await AiUsage.findById(id).lean())!.estimatedCostMicroUsd).toBe(10_000 * 4 + 16_000 * 20);
    userId = newId();
    await expect(reserve()).rejects.toMatchObject(reason("ai_paused"));
    await completeAiUsage(id, { status: "succeeded", attempts: [{ model: "claude-opus-5-5", inputTokens: 1000, outputTokens: 100 }] });
    await expect(reserve()).resolves.toBeTruthy();
    await PlatformSettings.updateOne({ _id: row._id }, { aiMonthlySpendCapUsd: 0 });
    await expect(reserve()).rejects.toMatchObject(reason("ai_paused"));
  });
});
