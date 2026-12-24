import { Types } from "mongoose";
import { beforeEach, describe, expect, it } from "vitest";
import { usagePeriod } from "@/lib/period";
import { websiteContentSchema } from "@/lib/site/content-schema";
import { AiUsage } from "@/models/ai-usage";
import { Media } from "@/models/media";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/models/platform-settings";
import { Template } from "@/models/template";
import { Website } from "@/models/website";
import { WebsiteVersion } from "@/models/website-version";
import type { SessionUser } from "@/server/access";
import { setupTestDatabase } from "@/test/mongo";
import { salonCopy } from "@/test/site-fixtures";
import { seedTemplates } from "../template-seed";
import { createWebsite, getOwnedWebsite, listWebsites, updateOwnedWebsite } from "../websites";
import { CopyError, type CopyRequest, type Copywriter } from "./copywriter";
import { runGeneration, startGeneration } from "./generate";

setupTestDatabase();

const user: SessionUser = {
  id: new Types.ObjectId().toString(),
  email: "o@x.ge",
  name: "o",
  emailVerified: true,
  role: "user",
  status: "active",
  locale: "ka",
};

const usage = { model: "claude-opus-5-5", inputTokens: 3000, outputTokens: 2000, cacheReadTokens: 0, cacheWriteTokens: 0 };

/** Fake copywriter: answers from a script of results, recording each request. */
function scripted(...results: ("ok" | CopyError)[]) {
  const requests: CopyRequest[] = [];
  const writer: Copywriter = {
    async write(request) {
      requests.push(request);
      const next = results.shift() ?? "ok";
      if (next instanceof CopyError) throw next;
      return { copy: salonCopy(), usage };
    },
  };
  return { writer, requests };
}

/** A salon website that has finished the wizard. */
async function readySite() {
  const site = await createWebsite(user.id, { businessName: "სალონი ნინო", businessType: "beauty_salon", language: "ka" });
  const id = String(site._id);
  const template = await Template.findOne({ key: "beauty_salon.elegant" }).lean();
  await Media.create({ websiteId: site._id, userId: user.id, storageKey: `sites/${id}/a`, widths: [640], url: "x", role: "interior", mimeType: "image/webp", sizeBytes: 1 });
  await updateOwnedWebsite(user.id, id, {
    templateId: String(template!._id),
    businessInfo: { shortDescription: "სალონი ვაკეში", phone: "+995 555 12 34 56", address: "თბილისი" },
    selectedFeatures: ["about", "services", "contact", "map", "call_button"],
    details: { services: [{ id: "s1", name: "თმის შეჭრა", price: 30 }] },
    wizardStep: 7,
  });
  return id;
}

async function generate(id: string, writer: Copywriter) {
  const { usageId } = await startGeneration(user, id, true);
  await runGeneration(id, usageId, writer);
}

beforeEach(async () => {
  await seedTemplates();
});

describe("generation", () => {
  it("builds, validates and saves version 1, recording tokens and cost", async () => {
    const id = await readySite();
    const { writer, requests } = scripted("ok");
    await generate(id, writer);

    const site = await Website.findById(id).lean();
    expect(site!.status).toBe("ready");
    expect(site!.currentVersion).toBe(1);
    expect(site!.wizardStep).toBe(8);
    expect(websiteContentSchema.safeParse(site!.content).success).toBe(true);
    expect(await WebsiteVersion.countDocuments({ websiteId: id, versionNumber: 1, source: "generation" })).toBe(1);

    const record = await AiUsage.findOne({ websiteId: id }).lean();
    expect(record).toMatchObject({ status: "succeeded", operation: "generation", inputTokens: 3000, outputTokens: 2000 });
    expect(record!.estimatedCostMicroUsd).toBe(3000 * 4 + 2000 * 20);
    expect(requests[0]).toMatchObject({ model: "claude-opus-5-5", effort: "medium", maxTokens: 16000 });
    // The owner's data reaches the prompt; the AI is not asked to rewrite their list.
    expect(requests[0].userMessage).toContain("თმის შეჭრა");
  });

  it("allows one generation per website per month", async () => {
    const id = await readySite();
    await generate(id, scripted("ok").writer);
    await expect(startGeneration(user, id, true)).rejects.toMatchObject({ details: { reason: "ai_limit" } });
  });

  it("does not charge the owner's allowance for a failed generation", async () => {
    const id = await readySite();
    await generate(id, scripted(new CopyError("refused", usage)).writer);
    let site = await Website.findById(id).lean();
    expect(site!.status).toBe("generation_failed");
    expect(site!.generation?.errorCode).toBe("refused");
    // Spent tokens are still recorded for cost tracking.
    expect(await AiUsage.findOne({ websiteId: id, status: "failed" }).lean()).toMatchObject({ outputTokens: 2000 });

    await generate(id, scripted("ok").writer);
    site = await Website.findById(id).lean();
    expect(site!.status).toBe("ready");
  });

  it("retries once on malformed output and sums both attempts", async () => {
    const id = await readySite();
    const { writer, requests } = scripted(new CopyError("invalid_output", usage), "ok");
    await generate(id, writer);
    expect(requests).toHaveLength(2);
    expect((await Website.findById(id).lean())!.status).toBe("ready");
    expect(await AiUsage.findOne({ websiteId: id }).lean()).toMatchObject({ status: "succeeded", outputTokens: 4000 });
  });

  it("gives up after the retry", async () => {
    const id = await readySite();
    await generate(id, scripted(new CopyError("truncated", usage), new CopyError("truncated", usage)).writer);
    expect((await Website.findById(id).lean())!.generation?.errorCode).toBe("truncated");
  });

  it("runs one generation at a time per website", async () => {
    const id = await readySite();
    await startGeneration(user, id, true);
    await expect(startGeneration(user, id, true)).rejects.toMatchObject({ details: { reason: "already_generating" } });
  });

  it("lets the owner try again when the server died while building", async () => {
    const id = await readySite();
    await startGeneration(user, id, true);
    expect((await getOwnedWebsite(user.id, id)).status).toBe("generating");

    const longAgo = new Date(Date.now() - 7 * 60_000);
    await Website.updateOne({ _id: id }, { $set: { "generation.startedAt": longAgo } });
    await AiUsage.updateOne({ websiteId: id }, { $set: { createdAt: longAgo } }, { timestamps: false, overwriteImmutable: true });
    expect(await getOwnedWebsite(user.id, id)).toMatchObject({ status: "generation_failed", generation: { phase: null, errorCode: "timed_out" } });

    await generate(id, scripted("ok").writer);
    expect((await Website.findById(id).lean())!.status).toBe("ready");
  });

  it("shows a dead build as failed in the list of websites, and leaves a running one alone", async () => {
    const [dead, running] = [await readySite(), await readySite()];
    await startGeneration(user, dead, true);
    await Website.updateOne({ _id: dead }, { $set: { "generation.startedAt": new Date(Date.now() - 7 * 60_000) } });
    await Website.updateOne({ _id: running }, { $set: { status: "generating", "generation.startedAt": new Date() } });
    const statuses = new Map((await listWebsites(user.id)).map((w) => [String(w._id), w.status]));
    expect([statuses.get(dead), statuses.get(running)]).toEqual(["generation_failed", "generating"]);
  });

  it("does not build a website without the required information", async () => {
    const id = await readySite();
    // As in drafts from before these fields were required.
    await Website.updateOne({ _id: id }, { $unset: { "businessInfo.phone": 1 } });
    await expect(startGeneration(user, id, true)).rejects.toMatchObject({ details: { reason: "info_missing" } });
    expect(await AiUsage.countDocuments({ websiteId: id })).toBe(0);
  });

  it("requires a confirmed email, a finished wizard and a configured AI", async () => {
    const id = await readySite();
    await expect(startGeneration({ ...user, emailVerified: false }, id, true)).rejects.toMatchObject({ status: 403 });
    await expect(startGeneration(user, id, false)).rejects.toMatchObject({ details: { reason: "ai_unavailable" } });
    expect((await Website.findById(id).lean())!.status).toBe("draft");

    const fresh = await createWebsite(user.id, { businessName: "x", businessType: "cafe", language: "ka" });
    await expect(startGeneration(user, String(fresh._id), true)).rejects.toMatchObject({ details: { reason: "setup_incomplete" } });
  });

  it("limits generations per account per day, across websites", async () => {
    await PlatformSettings.create({ ...DEFAULT_PLATFORM_SETTINGS, key: "global", aiMaxGenerationsPerUserPerDay: 1 });
    await generate(await readySite(), scripted("ok").writer);
    const second = await readySite();
    await expect(startGeneration(user, second, true)).rejects.toMatchObject({ details: { reason: "ai_daily_limit" } });
    // A refused start must not leave the website stuck in "generating".
    expect((await Website.findById(second).lean())!.status).toBe("draft");
  });

  it("pauses AI for everyone when the monthly spend cap is reached", async () => {
    await PlatformSettings.create({ ...DEFAULT_PLATFORM_SETTINGS, key: "global", aiMonthlySpendCapUsd: 1 });
    await AiUsage.create({
      userId: new Types.ObjectId(),
      websiteId: new Types.ObjectId(),
      operation: "edit",
      status: "succeeded",
      period: usagePeriod(),
      estimatedCostMicroUsd: 1_000_000,
    });
    await expect(startGeneration(user, await readySite(), true)).rejects.toMatchObject({ details: { reason: "ai_paused" } });
  });

  it("keeps the existing site when a later regeneration fails", async () => {
    await PlatformSettings.create({ ...DEFAULT_PLATFORM_SETTINGS, key: "global", aiLimits: { generation: 2, edit: 40, major_edit: 5 } });
    const id = await readySite();
    await generate(id, scripted("ok").writer);
    await generate(id, scripted(new CopyError("provider_error")).writer);
    const site = await Website.findById(id).lean();
    expect(site!.status).toBe("ready");
    expect(site!.currentVersion).toBe(1);
    expect(site!.generation?.errorCode).toBe("provider_error");
  });
});
