import "server-only";
import { z } from "zod";
import { collectMediaIds, websiteContentSchema, type WebsiteContent } from "@/lib/site/content-schema";
import { themeContrastIssues } from "@/lib/site/contrast";
import { Media } from "@/models/media";
import { Website } from "@/models/website";
import { WebsiteVersion } from "@/models/website-version";
import { ApiError, parseWith } from "@/server/api";
import { getOwnedWebsite } from "@/server/websites";

/** Autosaves within this window update the same restore point instead of creating new ones. */
const VERSION_WINDOW_MS = 10 * 60 * 1000;

export const saveContentSchema = z.object({
  content: z.unknown(),
  /** Revision the editor started from; a mismatch means another tab or the AI changed the site. */
  baseRevision: z.number().int().min(0),
  /** An applied AI proposal gets its own restore point, labelled with the request. */
  source: z.enum(["manual", "ai_edit"]).default("manual"),
  note: z.string().trim().max(500).optional(),
});

type OwnedSite = Awaited<ReturnType<typeof getOwnedWebsite>>;

/** Whole-site checks every write must pass: schema, readable colors, only this website's photos. */
export async function validateContent(site: OwnedSite, raw: unknown): Promise<WebsiteContent> {
  const content: WebsiteContent = parseWith(websiteContentSchema, raw);
  if (themeContrastIssues(content.theme.colors).length) {
    throw new ApiError("validation_failed", { "theme.colors": ["low_contrast"] });
  }
  const mediaIds = collectMediaIds(content);
  if (mediaIds.length) {
    const owned = await Media.countDocuments({ _id: { $in: mediaIds }, websiteId: site._id });
    if (owned !== mediaIds.length) throw new ApiError("validation_failed", { content: ["invalid_media"] });
  }
  return content;
}

/**
 * Writes validated content if the editor's revision is still current
 * (checked and written in one operation), then records a restore point.
 */
export async function writeContent(
  site: OwnedSite,
  content: WebsiteContent,
  baseRevision: number,
  version: { source: "manual" | "ai_edit" | "restore"; note?: string },
): Promise<{ revision: number }> {
  const updated = await Website.findOneAndUpdate(
    { _id: site._id, userId: site.userId, contentRevision: baseRevision, status: { $ne: "generating" } },
    { $set: { content }, $inc: { contentRevision: 1 } },
    { returnDocument: "after", projection: { contentRevision: 1 } },
  ).lean();
  if (!updated) throw new ApiError("conflict", { reason: "stale_revision" });

  const latest = await WebsiteVersion.findOne({ websiteId: site._id }).sort({ versionNumber: -1 }).lean();
  // Manual edits within a few minutes share one restore point; AI edits and restores always get their own.
  const mergeIntoLatest =
    version.source === "manual" &&
    latest?.source === "manual" &&
    latest.createdAt &&
    Date.now() - new Date(latest.createdAt).getTime() < VERSION_WINDOW_MS;
  if (mergeIntoLatest) {
    await WebsiteVersion.updateOne({ _id: latest._id }, { $set: { content } });
  } else {
    const versionNumber = (latest?.versionNumber ?? 0) + 1;
    await WebsiteVersion.create({
      websiteId: site._id,
      userId: site.userId,
      versionNumber,
      content,
      source: version.source,
      note: version.note,
    });
    await Website.updateOne({ _id: site._id }, { $set: { currentVersion: versionNumber } });
  }
  return { revision: updated.contentRevision };
}

/** Saves content from the editor (hand edits, or an AI proposal the owner applied). */
export async function saveContent(userId: string, websiteId: string, input: unknown): Promise<{ revision: number }> {
  const { content: raw, baseRevision, source, note } = parseWith(saveContentSchema, input);
  const site = await getOwnedWebsite(userId, websiteId);
  if (site.status === "generating") throw new ApiError("conflict", { reason: "generating" });
  const content = await validateContent(site, raw);
  return writeContent(site, content, baseRevision, { source, note: source === "ai_edit" ? note : undefined });
}
