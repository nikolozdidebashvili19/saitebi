import "server-only";
import { z } from "zod";
import type { VersionSource } from "@/lib/domain";
import type { WebsiteContent } from "@/lib/site/content-schema";
import { WebsiteVersion } from "@/models/website-version";
import { ApiError, parseWith } from "@/server/api";
import { validateContent, writeContent } from "@/server/content";
import { getOwnedWebsite } from "@/server/websites";

const LIST_LIMIT = 50;

export interface VersionSummary {
  versionNumber: number;
  source: VersionSource;
  note: string | null;
  createdAt: string;
}

/** Most recent restore points first. */
export async function listVersions(userId: string, websiteId: string): Promise<VersionSummary[]> {
  const site = await getOwnedWebsite(userId, websiteId);
  const versions = await WebsiteVersion.find({ websiteId: site._id }, { versionNumber: 1, source: 1, note: 1, createdAt: 1 })
    .sort({ versionNumber: -1 })
    .limit(LIST_LIMIT)
    .lean();
  return versions.map((v) => ({
    versionNumber: v.versionNumber,
    source: v.source as VersionSource,
    note: v.note ?? null,
    createdAt: new Date(v.createdAt as Date).toISOString(),
  }));
}

export const restoreVersionSchema = z.object({ baseRevision: z.number().int().min(0) });

/**
 * Makes an earlier version the current content. The old content passes the
 * same checks as any save (a photo deleted since then makes it unrestorable),
 * and the restore itself becomes a new version, so it can be undone too.
 */
export async function restoreVersion(
  userId: string,
  websiteId: string,
  versionNumber: number,
  input: unknown,
): Promise<{ revision: number; content: WebsiteContent }> {
  const { baseRevision } = parseWith(restoreVersionSchema, input);
  const site = await getOwnedWebsite(userId, websiteId);
  if (site.status === "generating") throw new ApiError("conflict", { reason: "generating" });
  const version = await WebsiteVersion.findOne({ websiteId: site._id, versionNumber }).lean();
  if (!version) throw new ApiError("not_found");

  const content = await validateContent(site, version.content).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === "validation_failed") {
      throw new ApiError("conflict", { reason: "version_unusable" });
    }
    throw error;
  });
  const { revision } = await writeContent(site, content, baseRevision, { source: "restore", note: String(versionNumber) });
  return { revision, content };
}
