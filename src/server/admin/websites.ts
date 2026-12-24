import "server-only";
import type { Types } from "mongoose";
import { z } from "zod";
import type { AdminActionType, BusinessType, DeploymentStatus, SubscriptionStatus, WebsiteStatus } from "@/lib/domain";
import { PublishedSite } from "@/models/published-site";
import { Subscription, type SubscriptionDoc } from "@/models/subscription";
import { User } from "@/models/user";
import { Website, type WebsiteDoc } from "@/models/website";
import type { SessionUser } from "@/server/access";
import { ApiError } from "@/server/api";
import { unpublishWebsite } from "@/server/publishing";
import { siteUrl } from "@/server/site-url";
import { grantsAccess } from "@/server/subscription-access";
import { toObjectId } from "@/server/websites";
import { audited } from "./audit";
import { contains, pageOf, type ListParams, type Page } from "./list";

export const WEBSITE_FILTERS = ["all", "published", "unpublished", "failed", "suspended"] as const;
export type WebsiteFilter = (typeof WEBSITE_FILTERS)[number];

export interface Owner {
  id: string;
  email: string;
  suspended: boolean;
}

export interface AdminWebsite {
  id: string;
  businessName: string;
  businessType: BusinessType;
  status: WebsiteStatus;
  deployment: DeploymentStatus;
  /** Visitors can open it: published, paid for, and neither it nor its owner is suspended. */
  online: boolean;
  /** Set once an address has been chosen. */
  url: string | null;
  subscription: SubscriptionStatus | null;
  /** Null when the account no longer exists. */
  owner: Owner | null;
  createdAt: string;
}

/** Accounts by id, with their email address. */
export async function ownersOf(ids: Types.ObjectId[]): Promise<Map<string, Owner>> {
  const users = await User.find({ _id: { $in: ids } }, { email: 1, status: 1 }).lean();
  return new Map(users.map((u) => [String(u._id), { id: String(u._id), email: u.email, suspended: u.status === "suspended" }]));
}

async function toAdminWebsites(sites: (WebsiteDoc & { _id: Types.ObjectId })[]): Promise<AdminWebsite[]> {
  const [owners, subscriptions] = await Promise.all([
    ownersOf(sites.map((s) => s.userId)),
    Subscription.find({ websiteId: { $in: sites.map((s) => s._id) }, status: { $ne: "incomplete" } }).sort({ createdAt: 1 }).lean(),
  ]);
  // The running subscription, or else the latest one that ended.
  const bySite = new Map<string, SubscriptionDoc>();
  for (const sub of subscriptions) {
    const id = String(sub.websiteId);
    if (sub.live || !bySite.get(id)?.live) bySite.set(id, sub);
  }

  return sites.map((site) => {
    const sub = bySite.get(String(site._id));
    const owner = owners.get(String(site.userId)) ?? null;
    const deployment = site.deployment?.status ?? "unpublished";
    return {
      id: String(site._id),
      businessName: site.businessName,
      businessType: site.businessType,
      status: site.status,
      deployment,
      online: deployment === "published" && !owner?.suspended && sub !== undefined && grantsAccess(sub),
      url: site.subdomain ? siteUrl(site.subdomain) : null,
      subscription: sub?.status ?? null,
      owner,
      createdAt: site.createdAt.toISOString(),
    };
  });
}

export async function listAllWebsites({ q, filter, page }: ListParams<WebsiteFilter>): Promise<Page<AdminWebsite>> {
  const where = {
    ...(q && { $or: [{ businessName: contains(q) }, { subdomain: contains(q) }] }),
    ...(filter !== "all" && { "deployment.status": filter }),
  };
  const { docs, info } = await pageOf(Website, where, page);
  return { ...info, rows: await toAdminWebsites(docs) };
}

export async function websitesOfUser(userId: string): Promise<AdminWebsite[]> {
  return toAdminWebsites(await Website.find({ userId: toObjectId(userId) }).sort({ createdAt: -1 }).lean());
}

export interface AdminWebsiteDetail extends AdminWebsite {
  phone: string | null;
  address: string | null;
  publishedAt: string | null;
}

export async function getAdminWebsite(id: string): Promise<AdminWebsiteDetail> {
  const site = await Website.findById(toObjectId(id)).lean();
  if (!site) throw new ApiError("not_found");
  const [summary] = await toAdminWebsites([site]);
  return {
    ...summary,
    phone: site.businessInfo?.phone ?? null,
    address: site.businessInfo?.address ?? null,
    publishedAt: site.deployment?.publishedAt?.toISOString() ?? null,
  };
}

export const websiteChangeSchema = z.strictObject({ action: z.enum(["suspend", "restore", "unpublish"]) });

/**
 * Suspending hides a website at once and stops its owner from publishing it.
 * Restoring puts back the copy that was online. Unpublishing takes it offline,
 * but the owner may publish it again.
 */
export async function changeWebsite(admin: SessionUser, id: string, { action }: z.infer<typeof websiteChangeSchema>): Promise<void> {
  const _id = toObjectId(id);
  const site = await Website.findById(_id, { userId: 1, businessName: 1, deployment: 1 }).lean();
  if (!site) throw new ApiError("not_found");
  const suspended = site.deployment?.status === "suspended";
  const log = <T>(type: AdminActionType, change: () => Promise<T>) =>
    audited(admin, { action: type, targetId: _id, targetLabel: site.businessName }, change);
  const setStatus = (status: DeploymentStatus) => Website.updateOne({ _id }, { $set: { "deployment.status": status } }, { timestamps: false });

  if (action === "unpublish") {
    if (!(await PublishedSite.exists({ websiteId: _id }))) throw new ApiError("conflict", { reason: "not_published" });
    await log("website_unpublished", () => unpublishWebsite(String(site.userId), id));
  } else if (action === "suspend" && !suspended) {
    // Also ends a publish that is running: it only finishes while the status is still `publishing`.
    await log("website_suspended", () => setStatus("suspended"));
  } else if (action === "restore" && suspended) {
    const published = await PublishedSite.exists({ websiteId: _id });
    await log("website_restored", () => setStatus(published ? "published" : "unpublished"));
  }
}
