import "server-only";
import type { Types } from "mongoose";
import type {
  AiOperation,
  BusinessType,
  DeploymentStatus,
  SiteLocale,
  SubscriptionStatus,
  WebsiteStatus,
} from "@/lib/domain";
import { usagePeriod } from "@/lib/period";
import type { WebsiteContent } from "@/lib/site/content-schema";
import { businessDetailsSchema, EMPTY_DETAILS, type BusinessDetails } from "@/lib/validation/details";
import { AiUsage } from "@/models/ai-usage";
import { Subscription } from "@/models/subscription";
import type { WebsiteDoc } from "@/models/website";
import { countedUsage } from "@/server/ai-usage";
import { getPublishingInfo, type PublishingInfo } from "@/server/publishing";
import { getPlatformSettings } from "@/server/settings";
import { siteUrl } from "@/server/site-url";
import { grantsAccess } from "@/server/subscription-access";
import { listWebsites } from "@/server/websites";

/**
 * Shapes sent to the browser. Built explicitly so internal fields
 * (owner id, raw content, provider ids) never leak by accident.
 */

type StoredWebsite = WebsiteDoc & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };

export interface UsageCounter {
  used: number;
  limit: number;
}

export interface WebsiteSummary {
  id: string;
  businessName: string;
  businessType: BusinessType;
  language: SiteLocale;
  status: WebsiteStatus;
  deploymentStatus: DeploymentStatus;
  url: string | null;
  subscription: {
    status: SubscriptionStatus;
    trialEnd: string | null;
    currentPeriodEnd: string | null;
    priceMinor: number;
    currency: string;
    /** After a failed payment, the website stays online until then; null once that time has passed. */
    graceUntil: string | null;
    cancelAtPeriodEnd: boolean;
  } | null;
  aiUsage: Record<AiOperation, UsageCounter>;
  /** Completed wizard steps. */
  wizardStep: number;
  /** True once generated content exists (preview possible). */
  hasContent: boolean;
  /** Whether the website has online booking, so its owner gets a bookings page. */
  takesBookings: boolean;
  updatedAt: string;
}

export interface WebsiteDetail extends WebsiteSummary {
  secondaryLanguage: SiteLocale | null;
  templateId: string | null;
  businessInfo: WebsiteDoc["businessInfo"];
  selectedFeatures: string[];
  designPreferences: WebsiteDoc["designPreferences"];
  details: BusinessDetails;
  publishing: PublishingInfo;
  /** Progress of the current or last AI generation. */
  generation: { phase: string | null; errorCode: string | null; startedAt: string | null; finishedAt: string | null };
  createdAt: string;
}

const iso = (date: Date | null | undefined) => (date ? date.toISOString() : null);

/** Stored details are re-validated; anything unreadable is dropped rather than sent. */
function parseDetails(value: unknown): BusinessDetails {
  const parsed = businessDetailsSchema.safeParse(value ?? {});
  if (parsed.success) return parsed.data;
  console.error("Stored website details failed validation", parsed.error.issues);
  return EMPTY_DETAILS;
}

/** Live subscription and this month's AI usage for each website, in two queries. */
async function loadRelated(websiteIds: Types.ObjectId[]) {
  const [subscriptions, usage, settings] = await Promise.all([
    Subscription.find({ websiteId: { $in: websiteIds }, live: true, status: { $ne: "incomplete" } }).lean(),
    AiUsage.aggregate<{ _id: { websiteId: Types.ObjectId; operation: AiOperation }; count: number }>([
      {
        $match: {
          websiteId: { $in: websiteIds },
          period: usagePeriod(),
          ...countedUsage(),
        },
      },
      { $group: { _id: { websiteId: "$websiteId", operation: "$operation" }, count: { $sum: 1 } } },
    ]),
    getPlatformSettings(),
  ]);

  const subscriptionByWebsite = new Map(subscriptions.map((s) => [String(s.websiteId), s]));
  const usageByWebsite = new Map<string, Partial<Record<AiOperation, number>>>();
  for (const row of usage) {
    const key = String(row._id.websiteId);
    usageByWebsite.set(key, { ...usageByWebsite.get(key), [row._id.operation]: row.count });
  }
  return { subscriptionByWebsite, usageByWebsite, limits: settings.aiLimits };
}

function toSummary(
  site: StoredWebsite,
  related: Awaited<ReturnType<typeof loadRelated>>,
): WebsiteSummary {
  const id = String(site._id);
  const sub = related.subscriptionByWebsite.get(id);
  const used = related.usageByWebsite.get(id) ?? {};
  const stored = site.deployment?.status ?? "unpublished";
  // A published site whose subscription has run out is not served (src/server/published-site.ts).
  const deploymentStatus = stored === "published" && !(sub && grantsAccess(sub)) ? "suspended" : stored;

  return {
    id,
    businessName: site.businessName,
    businessType: site.businessType,
    language: site.language,
    status: site.status,
    deploymentStatus,
    url: deploymentStatus === "published" && site.subdomain ? siteUrl(site.subdomain) : null,
    subscription: sub
      ? {
          status: sub.status,
          trialEnd: iso(sub.trialEnd),
          currentPeriodEnd: iso(sub.currentPeriodEnd),
          priceMinor: sub.priceMinor,
          currency: sub.currency,
          graceUntil: grantsAccess(sub) ? iso(sub.graceUntil) : null,
          cancelAtPeriodEnd: Boolean(sub.cancelAtPeriodEnd),
        }
      : null,
    aiUsage: {
      generation: { used: used.generation ?? 0, limit: related.limits.generation },
      edit: { used: used.edit ?? 0, limit: related.limits.edit },
      major_edit: { used: used.major_edit ?? 0, limit: related.limits.major_edit },
    },
    wizardStep: site.wizardStep,
    hasContent: site.content !== null && site.content !== undefined,
    takesBookings: Boolean((site.content as WebsiteContent | null)?.sections.some((s) => s.type === "booking" && s.props.kind === "appointment")),
    updatedAt: site.updatedAt.toISOString(),
  };
}

export async function listWebsiteSummaries(userId: string): Promise<WebsiteSummary[]> {
  const sites = (await listWebsites(userId)) as StoredWebsite[];
  if (sites.length === 0) return [];
  const related = await loadRelated(sites.map((s) => s._id));
  return sites.map((site) => toSummary(site, related));
}

export async function toWebsiteDetail(site: StoredWebsite): Promise<WebsiteDetail> {
  const [related, publishing] = await Promise.all([loadRelated([site._id]), getPublishingInfo(site)]);
  return {
    ...toSummary(site, related),
    secondaryLanguage: site.secondaryLanguage ?? null,
    templateId: site.templateId ? String(site.templateId) : null,
    businessInfo: site.businessInfo,
    selectedFeatures: [...site.selectedFeatures],
    designPreferences: site.designPreferences,
    details: parseDetails(site.details),
    publishing,
    generation: {
      phase: site.generation?.phase ?? null,
      errorCode: site.generation?.errorCode ?? null,
      startedAt: iso(site.generation?.startedAt),
      finishedAt: iso(site.generation?.finishedAt),
    },
    createdAt: site.createdAt.toISOString(),
  };
}
