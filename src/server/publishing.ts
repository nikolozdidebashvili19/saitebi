import "server-only";
import { createHash } from "node:crypto";
import type { Types } from "mongoose";
import { z } from "zod";
import { collectMediaIds, websiteContentSchema, type WebsiteContent } from "@/lib/site/content-schema";
import { emptySections } from "@/lib/site/nodes";
import { subdomainSchema, suggestSubdomain } from "@/lib/site-host";
import { Media } from "@/models/media";
import { PublishedSite, type PublishedSiteDoc } from "@/models/published-site";
import { Website, type WebsiteDoc } from "@/models/website";
import { assertEmailVerified, type SessionUser } from "@/server/access";
import { ApiError, parseWith } from "@/server/api";
import { validateContent } from "@/server/content";
import { mediaKeys } from "@/server/media";
import { isDuplicateKey } from "@/server/mongo-error";
import { getStorage, type ObjectStorage } from "@/server/storage";
import { assertSubscriptionActive, hasActiveSubscription } from "@/server/subscription-access";
import { getOwnedWebsite } from "@/server/websites";

/** A "publishing" lock older than this belongs to a request that died. */
const STALE_LOCK_MS = 60 * 1000;

export const publishSchema = z.object({ subdomain: subdomainSchema });

type StoredWebsite = WebsiteDoc & { _id: Types.ObjectId };
type OwnedSite = Awaited<ReturnType<typeof getOwnedWebsite>>;
type Snapshot = Omit<PublishedSiteDoc, "publishedAt" | "versionNumber" | "websiteId">;

/** Copies everything visitors will see out of the editable website. */
async function buildSnapshot(site: StoredWebsite): Promise<Snapshot> {
  const ids = collectMediaIds(site.content as WebsiteContent).sort();
  const media = await Media.find({ _id: { $in: ids }, websiteId: site._id }).sort({ _id: 1 }).lean();
  const data = {
    businessName: site.businessName,
    businessType: site.businessType,
    language: site.language,
    secondaryLanguage: site.secondaryLanguage ?? null,
    businessInfo: site.businessInfo ?? {},
    content: site.content as unknown,
    media: media.map((m) => ({
      id: String(m._id),
      storageKey: m.storageKey,
      widths: m.widths,
      width: m.width ?? null,
      height: m.height ?? null,
      alt: m.alt ?? null,
    })),
  };
  return { ...data, fingerprint: createHash("sha256").update(JSON.stringify(data)).digest("hex") } as Snapshot;
}

/** Deletes image files only the old published copy still needed. */
async function deleteUnusedFiles(
  websiteId: Types.ObjectId,
  old: Pick<PublishedSiteDoc, "media"> | null,
  next: Snapshot | null,
  storage: ObjectStorage,
) {
  const dropped = (old?.media ?? []).filter((m) => !next?.media.some((n) => n.id === m.id));
  if (!dropped.length) return;
  try {
    const kept = await Media.find({ _id: { $in: dropped.map((m) => m.id) }, websiteId }, { _id: 1 }).lean();
    const keptIds = new Set(kept.map((m) => String(m._id)));
    const keys = dropped.filter((m) => !keptIds.has(m.id)).flatMap((m) => mediaKeys(m));
    if (keys.length) await storage.delete(keys);
  } catch (error) {
    // The site itself is fine; an orphaned file is harmless.
    console.error(`Could not clean up old published images of website ${String(websiteId)}`, error);
  }
}

/** Takes the website's publishing lock, so publishing and unpublishing never interleave. */
async function lock(site: OwnedSite, set: Record<string, unknown> = {}) {
  const startedAt = new Date();
  const locked = await Website.findOneAndUpdate(
    {
      _id: site._id,
      userId: site.userId,
      status: { $ne: "generating" },
      $and: [
        { "deployment.status": { $ne: "suspended" } },
        {
          $or: [
            { "deployment.status": { $ne: "publishing" } },
            { "deployment.startedAt": { $lt: new Date(startedAt.getTime() - STALE_LOCK_MS) } },
          ],
        },
      ],
    },
    { $set: { ...set, "deployment.status": "publishing", "deployment.startedAt": startedAt } },
    { returnDocument: "after", timestamps: false },
  ).lean();
  if (!locked) throw new ApiError("conflict", { reason: "publish_busy" });

  /** Ends the operation, unless someone else (an admin suspending the site) changed the state meanwhile. */
  const release = (update: { $set: Record<string, unknown>; $unset?: Record<string, unknown> }) =>
    Website.updateOne(
      { _id: site._id, "deployment.status": "publishing", "deployment.startedAt": startedAt },
      update,
      { timestamps: false },
    );
  return { locked: locked as OwnedSite, release };
}

/**
 * Puts the current version of a website online, or updates the one that is.
 * The public copy is replaced in a single write, so visitors see either the
 * old site or the new one, and a failed update leaves the old one online.
 */
export async function publishWebsite(
  user: SessionUser,
  websiteId: string,
  input: unknown,
  storage: ObjectStorage = getStorage(),
): Promise<void> {
  const { subdomain } = parseWith(publishSchema, input);
  const site = await getOwnedWebsite(user.id, websiteId);
  assertEmailVerified(user);
  if (site.deployment?.status === "suspended") throw new ApiError("conflict", { reason: "site_suspended" });
  if (site.status === "generating") throw new ApiError("conflict", { reason: "generating" });
  if (!site.content) throw new ApiError("conflict", { reason: "no_content" });
  await assertSubscriptionActive(site._id);
  // Unreadable content is reported by the full check below.
  const readable = websiteContentSchema.safeParse(site.content);
  const empty = readable.success ? emptySections(readable.data) : [];
  if (empty.length) throw new ApiError("conflict", { reason: "empty_sections", sections: empty });

  const { locked, release } = await lock(site, { subdomain }).catch((error: unknown) => {
    // The unique index decides, so two owners can never get the same address.
    if (isDuplicateKey(error)) throw new ApiError("validation_failed", { subdomain: ["taken"] });
    throw error;
  });
  const old = await PublishedSite.findOne({ websiteId: site._id }).lean();

  try {
    await validateContent(locked, locked.content).catch((error: unknown) => {
      if (error instanceof ApiError) throw new ApiError("conflict", { reason: "invalid_content" });
      throw error;
    });
    const snapshot = await buildSnapshot(locked);
    const publishedAt = new Date();
    const versionNumber = locked.currentVersion;
    await PublishedSite.replaceOne(
      { websiteId: site._id },
      { websiteId: site._id, ...snapshot, versionNumber, publishedAt },
      { upsert: true },
    );
    await release({
      $set: {
        "deployment.status": "published",
        "deployment.publishedVersion": versionNumber,
        "deployment.publishedAt": publishedAt,
        "deployment.lastError": null,
      },
    });
    await deleteUnusedFiles(site._id, old, snapshot, storage);
  } catch (error) {
    if (!(error instanceof ApiError)) console.error(`Publishing website ${websiteId} failed`, error);
    const reason = error instanceof ApiError ? (error.details as { reason?: string })?.reason : undefined;
    // Give back the previous address too: nothing about the public site has changed.
    await release({
      $set: {
        "deployment.status": old ? "published" : "failed",
        "deployment.lastError": reason ?? "internal_error",
        ...(site.subdomain && { subdomain: site.subdomain }),
      },
      ...(!site.subdomain && { $unset: { subdomain: "" } }),
    }).catch((e: unknown) => console.error(`Could not record failed publishing of website ${websiteId}`, e));
    throw error;
  }
}

/** Takes a website offline. Its address stays reserved for the owner. */
export async function unpublishWebsite(
  userId: string,
  websiteId: string,
  storage: ObjectStorage = getStorage(),
): Promise<void> {
  const site = await getOwnedWebsite(userId, websiteId);
  if (site.deployment?.status === "suspended") throw new ApiError("conflict", { reason: "site_suspended" });
  const { release } = await lock(site);
  let old: Pick<PublishedSiteDoc, "media"> | null;
  try {
    old = await PublishedSite.findOneAndDelete({ websiteId: site._id }).lean();
  } catch (error) {
    await release({ $set: { "deployment.status": site.deployment?.status ?? "unpublished" } });
    throw error;
  }
  await release({
    $set: { "deployment.status": "unpublished", "deployment.publishedVersion": null, "deployment.lastError": null },
  });
  await deleteUnusedFiles(site._id, old, null, storage);
}

export interface PublishingInfo {
  /** The site's address, or a free suggestion before the first publish. */
  subdomain: string;
  /** A copy is online (subject to the subscription). */
  live: boolean;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  subscriptionActive: boolean;
  /** Taken down by an administrator. */
  suspended: boolean;
  lastError: string | null;
}

async function freeSubdomain(businessName: string): Promise<string> {
  const base = suggestSubdomain(businessName);
  const taken = new Set(
    (await Website.find({ subdomain: { $regex: `^${base}(-\\d+)?$` } }, { subdomain: 1 }).lean()).map((s) => s.subdomain),
  );
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** State of publishing for the owner's dashboard. */
export async function getPublishingInfo(site: StoredWebsite): Promise<PublishingInfo> {
  const [published, subscriptionActive, subdomain] = await Promise.all([
    PublishedSite.findOne({ websiteId: site._id }, { fingerprint: 1, publishedAt: 1 }).lean(),
    hasActiveSubscription(site._id),
    site.subdomain ?? freeSubdomain(site.businessName),
  ]);
  return {
    subdomain,
    live: published !== null,
    publishedAt: published?.publishedAt.toISOString() ?? null,
    hasUnpublishedChanges:
      published !== null && Boolean(site.content) && (await buildSnapshot(site)).fingerprint !== published.fingerprint,
    subscriptionActive,
    suspended: site.deployment?.status === "suspended",
    lastError: site.deployment?.lastError ?? null,
  };
}
