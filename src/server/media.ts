import "server-only";
import { Types } from "mongoose";
import type { MediaRole } from "@/lib/domain";
import { collectMediaIds } from "@/lib/site/content-schema";
import { PHOTO_LISTS } from "@/lib/validation/details";
import { SINGLE_IMAGE_ROLES, updateMediaSchema } from "@/lib/validation/media";
import { Media, type MediaDoc } from "@/models/media";
import { PublishedSite, type PublishedSiteDoc } from "@/models/published-site";
import { Website } from "@/models/website";
import { ApiError, parseWith } from "@/server/api";
import { countHit } from "@/server/hit-counter";
import { processImage } from "@/server/images";
import { getPlatformSettings } from "@/server/settings";
import { getStorage, type ObjectStorage } from "@/server/storage";
import { getOwnedWebsite, toObjectId } from "@/server/websites";
import type { SiteImage } from "@/site/render-context";

/** Processing images is expensive, and replacing one never runs into the photo limit. */
const MAX_UPLOADS_PER_MINUTE = 60;

export interface MediaItem {
  id: string;
  role: MediaRole;
  alt: string | null;
  width: number | null;
  height: number | null;
  order: number;
  /** Largest size. */
  url: string;
  /** Every stored size, ascending, for `srcset`. */
  sources: { width: number; url: string }[];
}

type StoredMedia = MediaDoc & { _id: Types.ObjectId };

const variantKey = (prefix: string, width: number) => `${prefix}/${width}.webp`;

/** All storage keys of a media record. */
export function mediaKeys(media: Pick<MediaDoc, "storageKey" | "widths">): string[] {
  return media.widths.map((w) => variantKey(media.storageKey, w));
}

function toItem(media: StoredMedia, storage: ObjectStorage): MediaItem {
  return {
    id: String(media._id),
    role: media.role,
    alt: media.alt ?? null,
    width: media.width ?? null,
    height: media.height ?? null,
    order: media.order,
    url: media.url,
    sources: media.widths.map((w) => ({ width: w, url: storage.publicUrl(variantKey(media.storageKey, w)) })),
  };
}

export async function listMedia(userId: string, websiteId: string): Promise<MediaItem[]> {
  const site = await getOwnedWebsite(userId, websiteId);
  const media = await Media.find({ websiteId: site._id }).sort({ role: 1, order: 1, createdAt: 1 }).lean();
  const storage = getStorage();
  return media.map((m) => toItem(m, storage));
}

/**
 * Validates, processes and stores one image. Files are written before the
 * database record and removed again if anything after them fails, so a
 * failed upload leaves nothing behind.
 */
export async function uploadMedia(
  userId: string,
  websiteId: string,
  input: { bytes: Uint8Array; role: MediaRole },
  storage: ObjectStorage = getStorage(),
): Promise<MediaItem> {
  const site = await getOwnedWebsite(userId, websiteId);
  const settings = await getPlatformSettings();
  if (input.bytes.byteLength > settings.maxUploadBytes) throw new ApiError("payload_too_large");

  const replaces = (SINGLE_IMAGE_ROLES as readonly string[]).includes(input.role)
    ? await Media.find({ websiteId: site._id, role: input.role }).lean()
    : [];
  const count = await Media.countDocuments({ websiteId: site._id });
  if (count - replaces.length >= settings.maxMediaPerWebsite) {
    throw new ApiError("conflict", { reason: "media_limit", limit: settings.maxMediaPerWebsite });
  }

  if ((await countHit(`upload:${userId}`, 60_000)) > MAX_UPLOADS_PER_MINUTE) throw new ApiError("rate_limited");

  const image = await processImage(input.bytes);
  const mediaId = new Types.ObjectId();
  const prefix = `sites/${String(site._id)}/${String(mediaId)}`;
  const written: string[] = [];
  let created: StoredMedia;

  try {
    for (const variant of image.variants) {
      const key = variantKey(prefix, variant.width);
      await storage.put(key, variant.data, "image/webp");
      written.push(key);
    }
    const last = await Media.findOne({ websiteId: site._id, role: input.role }).sort({ order: -1 }).lean();
    const largest = image.variants[image.variants.length - 1];
    const media = await Media.create({
      _id: mediaId,
      websiteId: site._id,
      userId: toObjectId(userId),
      storageKey: prefix,
      url: storage.publicUrl(variantKey(prefix, largest.width)),
      widths: image.variants.map((v) => v.width),
      role: input.role,
      mimeType: "image/webp",
      sizeBytes: image.variants.reduce((sum, v) => sum + v.data.byteLength, 0),
      width: image.width,
      height: image.height,
      order: (last?.order ?? -1) + 1,
    });
    created = media.toObject() as StoredMedia;
  } catch (error) {
    await storage.delete(written).catch((cleanup: unknown) => console.error("Upload cleanup failed", cleanup));
    throw error;
  }

  // Only after the new image is safely stored: use it wherever the logo/cover it replaces was, then remove that.
  for (const old of replaces) {
    await replaceInContent(site._id, String(old._id), String(mediaId));
    await removeMedia(site._id, old as StoredMedia, storage);
  }
  return toItem(created, storage);
}

/** Points the website's content at a new image, so replacing the logo or cover never leaves a dead reference. */
async function replaceInContent(websiteId: Types.ObjectId, oldId: string, newId: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const site = await Website.findById(websiteId, { content: 1, contentRevision: 1 }).lean();
    const content = site?.content as { sections: [] } | null | undefined;
    if (!site || !content || !collectMediaIds(content).includes(oldId)) return;
    // Ids are unique 24-digit hex strings, so replacing them in the serialized content is exact.
    const updated = JSON.parse(JSON.stringify(content).replaceAll(oldId, newId)) as unknown;
    const result = await Website.updateOne(
      { _id: websiteId, contentRevision: site.contentRevision },
      { $set: { content: updated }, $inc: { contentRevision: 1 } },
    );
    if (result.modifiedCount) return;
  }
  throw new ApiError("conflict", { reason: "stale_revision" });
}

async function findOwnedMedia(userId: string, websiteId: string, mediaId: string) {
  const site = await getOwnedWebsite(userId, websiteId);
  const media = await Media.findOne({ _id: toObjectId(mediaId), websiteId: site._id }).lean();
  if (!media) throw new ApiError("not_found");
  return { site, media: media as StoredMedia };
}

export async function updateMedia(userId: string, websiteId: string, mediaId: string, input: unknown) {
  const data = parseWith(updateMediaSchema, input);
  const { site, media } = await findOwnedMedia(userId, websiteId, mediaId);
  if (data.role && data.role !== media.role && (SINGLE_IMAGE_ROLES as readonly string[]).includes(data.role)) {
    // Moving into a single-image role must not leave two logos.
    if (await Media.exists({ websiteId: site._id, role: data.role })) {
      throw new ApiError("conflict", { reason: "role_taken" });
    }
  }
  // Only touch alt text when the request sends it (blank clears it).
  const altSent = typeof input === "object" && input !== null && "alt" in input;
  const updated = await Media.findOneAndUpdate(
    { _id: media._id },
    { $set: { ...(data.role && { role: data.role }), ...(altSent && { alt: data.alt ?? null }) } },
    { returnDocument: "after", runValidators: true },
  ).lean();
  return toItem(updated as StoredMedia, getStorage());
}

/** Sets the order of a role's images to the given id order. Ids must be exactly that role's images. */
export async function reorderMedia(userId: string, websiteId: string, role: MediaRole, ids: string[]) {
  const site = await getOwnedWebsite(userId, websiteId);
  const current = await Media.find({ websiteId: site._id, role }, { _id: 1 }).lean();
  const known = new Set(current.map((m) => String(m._id)));
  if (ids.length !== known.size || new Set(ids).size !== ids.length || !ids.every((id) => known.has(id))) {
    throw new ApiError("validation_failed", { ids: ["mismatch"] });
  }
  await Media.bulkWrite(
    ids.map((id, order) => ({ updateOne: { filter: { _id: toObjectId(id), websiteId: site._id }, update: { $set: { order } } } })),
  );
  return listMedia(userId, websiteId);
}

export async function deleteMedia(userId: string, websiteId: string, mediaId: string) {
  const { site, media } = await findOwnedMedia(userId, websiteId, mediaId);
  const website = await Website.findById(site._id, { content: 1 }).lean();
  const content = website?.content as { sections?: unknown[] } | null | undefined;
  if (content?.sections && collectMediaIds(content as { sections: [] }).includes(String(media._id))) {
    // Removing it would break the live site; the editor replaces it first (ticket 12).
    throw new ApiError("conflict", { reason: "media_in_use" });
  }
  await removeMedia(site._id, media, getStorage());
}

async function removeMedia(websiteId: Types.ObjectId, media: StoredMedia, storage: ObjectStorage) {
  await Media.deleteOne({ _id: media._id });
  // A dish, service, product or person with this photo simply loses it.
  // Filtered on the reference so sites without that list are not touched (the update would fail).
  for (const list of PHOTO_LISTS) {
    await Website.updateOne(
      { _id: websiteId, [`details.${list}.photoMediaId`]: String(media._id) },
      { $unset: { [`details.${list}.$[item].photoMediaId`]: "" } },
      { arrayFilters: [{ "item.photoMediaId": String(media._id) }] },
    );
  }
  // The published copy may still show this image; its files then go at the next publish or unpublish.
  if (await PublishedSite.exists({ websiteId, "media.id": String(media._id) })) return;
  await storage.delete(mediaKeys(media)).catch((error: unknown) => {
    // The record is gone; an orphaned file is harmless and logged for cleanup.
    console.error(`Failed to delete files of media ${String(media._id)}`, error);
  });
}

/** All images of a website keyed by id, in the shape the site renderer uses. Not ownership-checked: callers are. */
export async function mediaForSite(websiteId: Types.ObjectId): Promise<Record<string, SiteImage>> {
  const storage = getStorage();
  const media = await Media.find({ websiteId }).lean();
  return Object.fromEntries(
    media.map((m) => {
      const item = toItem(m as StoredMedia, storage);
      return [item.id, { sources: item.sources, width: item.width, height: item.height, alt: item.alt }];
    }),
  );
}

/** Images of a published copy, in the shape the site renderer uses. */
export function publishedImages(media: PublishedSiteDoc["media"]): Record<string, SiteImage> {
  const storage = getStorage();
  return Object.fromEntries(
    media.map((m) => [
      m.id,
      {
        sources: m.widths.map((w) => ({ width: w, url: storage.publicUrl(variantKey(m.storageKey, w)) })),
        width: m.width ?? null,
        height: m.height ?? null,
        alt: m.alt ?? null,
      },
    ]),
  );
}
