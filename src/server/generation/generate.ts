import "server-only";
import { Types } from "mongoose";
import { ZodError } from "zod";
import { assembleSite, planContent, siteCopySchema, type SiteSource } from "@/lib/site/assemble";
import { collectMediaIds } from "@/lib/site/content-schema";
import { businessDetailsSchema } from "@/lib/validation/details";
import { WIZARD_STEPS, stepIndex } from "@/lib/wizard";
import { Media } from "@/models/media";
import { Website, type WebsiteDoc } from "@/models/website";
import { WebsiteVersion } from "@/models/website-version";
import { alertOperator } from "@/server/alerts";
import { assertEmailVerified, type SessionUser } from "@/server/access";
import { completeAiUsage, reserveAiUsage, type UsageAttempt } from "@/server/ai-usage";
import { ApiError } from "@/server/api";
import { getPlatformSettings } from "@/server/settings";
import { getTemplateBlueprint } from "@/server/templates";
import { getOwnedWebsite } from "@/server/websites";
import { CopyError, type Copywriter } from "./copywriter";
import { buildGenerationRequest } from "./prompt";

/** A "generating" lock older than this belongs to a job that died; a new one may take over. */
const STALE_LOCK_MS = 10 * 60 * 1000;
/** One retry for answers that were cut off or did not match the schema. */
const MAX_ATTEMPTS = 2;

export type GenerationPhase = "planning" | "writing" | "assembling" | "saving";

/**
 * Checks everything a generation needs, locks the website against parallel
 * runs and reserves AI usage. Fast; the slow work happens in runGeneration.
 */
export async function startGeneration(
  user: SessionUser,
  websiteId: string,
  copywriterAvailable: boolean,
): Promise<{ usageId: string }> {
  const site = await getOwnedWebsite(user.id, websiteId);
  assertEmailVerified(user);
  if (site.wizardStep < stepIndex("review")) throw new ApiError("conflict", { reason: "setup_incomplete" });
  if (!site.templateId) throw new ApiError("validation_failed", { templateId: ["required"] });
  await getTemplateBlueprint(String(site.templateId), site.businessType).catch(() => {
    throw new ApiError("validation_failed", { templateId: ["invalid_template"] });
  });
  if (!copywriterAvailable) throw new ApiError("conflict", { reason: "ai_unavailable" });

  const previous = await Website.findOneAndUpdate(
    {
      _id: site._id,
      userId: site.userId,
      $or: [{ status: { $ne: "generating" } }, { "generation.startedAt": { $lt: new Date(Date.now() - STALE_LOCK_MS) } }],
    },
    {
      $set: {
        status: "generating",
        generation: { phase: "planning", startedAt: new Date(), finishedAt: null, errorCode: null },
      },
      // Starting generation completes the wizard's review step.
      $max: { wizardStep: WIZARD_STEPS.length },
    },
    { returnDocument: "before" },
  ).lean();
  if (!previous) throw new ApiError("conflict", { reason: "already_generating" });

  try {
    const usageId = await reserveAiUsage({ userId: user.id, websiteId, operation: "generation" });
    return { usageId };
  } catch (error) {
    await Website.updateOne(
      { _id: site._id },
      { $set: { status: previous.status === "generating" ? (previous.content ? "ready" : "draft") : previous.status, generation: previous.generation } },
    );
    throw error;
  }
}

async function setPhase(websiteId: Types.ObjectId, phase: GenerationPhase) {
  await Website.updateOne({ _id: websiteId, status: "generating" }, { $set: { "generation.phase": phase } });
}

/** Everything the owner entered, in the form generation works from. */
export function siteSourceOf(site: WebsiteDoc): SiteSource {
  return {
    businessName: site.businessName,
    businessType: site.businessType,
    language: site.language,
    secondaryLanguage: site.secondaryLanguage ?? null,
    businessInfo: (site.businessInfo ?? {}) as SiteSource["businessInfo"],
    selectedFeatures: site.selectedFeatures,
    details: businessDetailsSchema.parse(site.details ?? {}),
    designPreferences: site.designPreferences ?? {},
  };
}

/**
 * Plans, writes, assembles, validates and saves the website. Never throws:
 * failures are recorded on the website (with a stable error code) and in usage.
 */
export async function runGeneration(websiteId: string, usageId: string, copywriter: Copywriter): Promise<void> {
  const id = new Types.ObjectId(websiteId);
  const attempts: UsageAttempt[] = [];

  try {
    const site = await Website.findById(id).lean();
    if (!site?.templateId) throw new ApiError("not_found");
    const [blueprint, media, settings] = await Promise.all([
      getTemplateBlueprint(String(site.templateId), site.businessType),
      Media.find({ websiteId: id }, { role: 1, order: 1 }).lean(),
      getPlatformSettings(),
    ]);

    const source = siteSourceOf(site);
    const sourceMedia = media.map((m) => ({ id: String(m._id), role: m.role, order: m.order }));
    const plan = planContent(blueprint, source, sourceMedia);

    await setPhase(id, "writing");
    const request = {
      schema: siteCopySchema(plan),
      userMessage: buildGenerationRequest(source, plan),
      model: settings.aiGenerationModel,
      effort: settings.aiGenerationEffort,
      maxTokens: settings.aiMaxOutputTokens,
    };

    let content;
    for (let attempt = 1; ; attempt++) {
      try {
        const result = await copywriter.write(request);
        attempts.push(result.usage);
        await setPhase(id, "assembling");
        content = assembleSite(plan, source, sourceMedia, result.copy);
        break;
      } catch (error) {
        if (error instanceof CopyError && error.usage) attempts.push(error.usage);
        const retryable =
          error instanceof ZodError || (error instanceof CopyError && (error.code === "invalid_output" || error.code === "truncated"));
        if (!retryable || attempt >= MAX_ATTEMPTS) throw error;
        await setPhase(id, "writing");
      }
    }

    // Defense in depth: content may only reference this website's own uploads.
    const own = new Set(sourceMedia.map((m) => m.id));
    if (!collectMediaIds(content).every((mediaId) => own.has(mediaId))) throw new Error("foreign media in content");

    await setPhase(id, "saving");
    const versionNumber = (site.currentVersion ?? 0) + 1;
    await WebsiteVersion.create({
      websiteId: id,
      userId: site.userId,
      versionNumber,
      content,
      source: "generation",
    });
    await Website.updateOne(
      { _id: id },
      {
        $set: {
          content,
          currentVersion: versionNumber,
          status: "ready",
          // Open editors hold an older revision and must reload instead of overwriting this.
          contentRevision: (site.contentRevision ?? 0) + 1,
          generation: { phase: null, startedAt: site.generation?.startedAt ?? null, finishedAt: new Date(), errorCode: null },
        },
      },
    );
    await completeAiUsage(usageId, { status: "succeeded", attempts });
  } catch (error) {
    const errorCode =
      error instanceof CopyError ? error.code : error instanceof ZodError ? "invalid_output" : "internal_error";
    if (!(error instanceof CopyError)) {
      console.error(`Generation failed for website ${websiteId}`, error);
      await alertOperator("generation", "Building a website failed", error);
    }

    await completeAiUsage(usageId, { status: "failed", attempts, errorCode }).catch((e: unknown) =>
      console.error("Could not record failed AI usage", e),
    );
    const current = await Website.findById(id, { content: 1 }).lean();
    await Website.updateOne(
      { _id: id },
      {
        $set: {
          // A failed regeneration keeps the existing site.
          status: current?.content ? "ready" : "generation_failed",
          "generation.phase": null,
          "generation.finishedAt": new Date(),
          "generation.errorCode": errorCode,
        },
      },
    );
  }
}
