import "server-only";
import { Types } from "mongoose";
import { ApiError, parseWith } from "@/server/api";
import { sanitizeFeatures } from "@/lib/site/catalog";
import { PHOTO_LISTS } from "@/lib/validation/details";
import { missingInfo, stepIndex } from "@/lib/wizard";
import { AI_REQUEST_TTL_MS } from "@/server/ai-usage";
import { countHit } from "@/server/hit-counter";
import { getPlatformSettings } from "@/server/settings";
import { getTemplateBlueprint } from "@/server/templates";
import { Booking } from "@/models/booking";
import { Media } from "@/models/media";
import { PublishedSite } from "@/models/published-site";
import { SiteMessage } from "@/models/site-message";
import { Template } from "@/models/template";
import { Subscription } from "@/models/subscription";
import { Website } from "@/models/website";
import { WebsiteVersion } from "@/models/website-version";
import {
  createWebsiteSchema,
  updateWebsiteSchema,
  type CreateWebsiteInput,
  type UpdateWebsiteInput,
} from "@/lib/validation/website";

const HOUR_MS = 60 * 60 * 1000;
/** Far more than anyone needs; stops scripts from filling the database. */
const MAX_NEW_WEBSITES_PER_HOUR = 20;

/**
 * The only way the app reads or writes websites. Every query is scoped by the
 * owner's id, so one user can never reach another user's site. A website that
 * exists but belongs to someone else is reported as `not_found`, not
 * `forbidden`, so ids cannot be probed.
 */

export function toObjectId(id: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id) || String(new Types.ObjectId(id)) !== id.toLowerCase()) {
    throw new ApiError("not_found");
  }
  return new Types.ObjectId(id);
}

function ownerFilter(userId: string, websiteId: string) {
  return { _id: toObjectId(websiteId), userId: toObjectId(userId) };
}

export async function listWebsites(userId: string) {
  const websites = await Website.find({ userId: toObjectId(userId) })
    .sort({ createdAt: -1 })
    .lean();
  return Promise.all(websites.map((website) => closeDeadGeneration(website)));
}

export async function createWebsite(userId: string, input: CreateWebsiteInput) {
  const data = parseWith(createWebsiteSchema, input);
  if ((await countHit(`create-website:${userId}`, HOUR_MS)) > MAX_NEW_WEBSITES_PER_HOUR) throw new ApiError("rate_limited");
  // Creating the draft completes the wizard's first step (name and business type).
  const website = await Website.create({ ...data, userId: toObjectId(userId), wizardStep: 1 });
  return website.toObject();
}

export async function getOwnedWebsite(userId: string, websiteId: string) {
  const website = await Website.findOne(ownerFilter(userId, websiteId)).lean();
  if (!website) throw new ApiError("not_found");
  return closeDeadGeneration(website);
}

/**
 * The server can stop in the middle of building a website. Without this the
 * website would stay "generating" forever: no retry, no editor, no publishing.
 */
async function closeDeadGeneration<T extends { _id: Types.ObjectId; status: string; content?: unknown; generation?: { startedAt?: Date | null } | null }>(website: T): Promise<T> {
  const startedAt = website.generation?.startedAt;
  if (website.status !== "generating" || !startedAt || startedAt.getTime() > Date.now() - AI_REQUEST_TTL_MS) return website;
  const closed = await Website.findOneAndUpdate(
    // The start time makes sure a run that has just begun is left alone.
    { _id: website._id, status: "generating", "generation.startedAt": startedAt },
    {
      $set: {
        status: website.content ? "ready" : "generation_failed",
        "generation.phase": null,
        "generation.finishedAt": new Date(),
        "generation.errorCode": "timed_out",
      },
    },
    { returnDocument: "after" },
  ).lean();
  return (closed as T | null) ?? website;
}

export async function updateOwnedWebsite(
  userId: string,
  websiteId: string,
  input: UpdateWebsiteInput,
) {
  const data = parseWith(updateWebsiteSchema, input);
  const filter = ownerFilter(userId, websiteId);
  const current = await Website.findOne(filter, {
    businessType: 1,
    templateId: 1,
    selectedFeatures: 1,
  }).lean();
  if (!current) throw new ApiError("not_found");

  const { templateId, selectedFeatures, wizardStep, ...rest } = data;
  // Unfinished information can be saved for later, but not continued with.
  if (rest.businessInfo && wizardStep !== undefined && wizardStep > stepIndex("info")) {
    const missing = missingInfo(rest.businessInfo);
    if (missing.length) throw new ApiError("validation_failed", Object.fromEntries(missing.map((field) => [`businessInfo.${field}`, ["required"]])));
  }
  const category = data.businessType ?? current.businessType;
  const categoryChanged = category !== current.businessType;
  const set: Record<string, unknown> = { ...rest };
  if (rest.details) {
    // Customers choose whom to book by this text. Checked only while the team is in use, so older entries block nothing else.
    if ((selectedFeatures ?? current.selectedFeatures).includes("team")) {
      const missing = rest.details.team.flatMap((m, i) => (m.bio ? [] : [[`details.team.${i}.bio`, ["required"]]]));
      if (missing.length) throw new ApiError("validation_failed", Object.fromEntries(missing));
    }
    // Photos of dishes, services, products and people must be this website's own uploads.
    const idsOf = (list: (typeof PHOTO_LISTS)[number]) => rest.details![list].flatMap((i) => (i.photoMediaId ? [i.photoMediaId.toLowerCase()] : []));
    const photoIds = [...new Set(PHOTO_LISTS.flatMap(idsOf))];
    if (photoIds.length) {
      const owned = await Media.find({ _id: { $in: photoIds.map(toObjectId) }, websiteId: current._id }, { _id: 1 }).lean();
      const ownedIds = new Set(owned.map((m) => String(m._id)));
      const invalid = PHOTO_LISTS.filter((list) => idsOf(list).some((id) => !ownedIds.has(id)));
      if (invalid.length) {
        throw new ApiError("validation_failed", Object.fromEntries(invalid.map((list) => [`details.${list}`, ["invalid_media"]])));
      }
    }
    // Free-form (Mixed) data: drop undefined fields, which MongoDB would store as null.
    set.details = JSON.parse(JSON.stringify(rest.details));
  }

  // Features: only those this category offers and the admin has not disabled.
  if (selectedFeatures !== undefined || categoryChanged) {
    const { disabledFeatures } = await getPlatformSettings();
    set.selectedFeatures = sanitizeFeatures(
      category,
      selectedFeatures ?? current.selectedFeatures,
      disabledFeatures,
    );
  }

  // Template: must be an active template of the website's category.
  if (templateId) {
    await getTemplateBlueprint(templateId, category).catch((error: unknown) => {
      if (error instanceof ApiError && error.code === "not_found") {
        throw new ApiError("validation_failed", { templateId: ["invalid_template"] });
      }
      throw error;
    });
    set.templateId = toObjectId(templateId);
  } else if (templateId === null) {
    set.templateId = null;
  } else if (categoryChanged && current.templateId) {
    const fits = await Template.exists({ _id: current.templateId, category });
    if (!fits) set.templateId = null;
  }

  const website = await Website.findOneAndUpdate(
    filter,
    { $set: set, ...(wizardStep !== undefined && { $max: { wizardStep } }) },
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!website) throw new ApiError("not_found");
  return website;
}

/**
 * Deletes a website and everything stored for it, its customers' bookings and
 * messages included. A website with a live
 * subscription must be cancelled first so the owner is never billed for a
 * site that no longer exists. An unfinished checkout does not count: if it is
 * paid later, the payment sync cancels it.
 *
 * Returns the storage keys of the deleted images so the caller can remove the
 * files from storage.
 */
export async function deleteOwnedWebsite(userId: string, websiteId: string) {
  const filter = ownerFilter(userId, websiteId);
  const website = await Website.findOne(filter, { _id: 1 }).lean();
  if (!website) throw new ApiError("not_found");

  const liveSubscription = await Subscription.exists({ websiteId: website._id, live: true, status: { $ne: "incomplete" }, cancelAtPeriodEnd: false });
  if (liveSubscription) throw new ApiError("conflict", { reason: "subscription_active" });

  const media = await Media.find({ websiteId: website._id }, { storageKey: 1, widths: 1 }).lean();

  const published = await PublishedSite.findOne({ websiteId: website._id }, { media: 1 }).lean();

  await Website.deleteOne(filter);
  await Promise.all([
    WebsiteVersion.deleteMany({ websiteId: website._id }),
    Media.deleteMany({ websiteId: website._id }),
    PublishedSite.deleteOne({ websiteId: website._id }),
    Booking.deleteMany({ websiteId: website._id }),
    SiteMessage.deleteMany({ websiteId: website._id }),
    Subscription.deleteMany({ websiteId: website._id, status: "incomplete" }),
  ]);

  // Same key layout as src/server/media.ts: `{storageKey}/{width}.webp`.
  // The published copy may hold images already removed from the draft.
  const keys = [...media, ...(published?.media ?? [])].flatMap((m) => m.widths.map((w) => `${m.storageKey}/${w}.webp`));
  return { storageKeys: [...new Set(keys)] };
}
