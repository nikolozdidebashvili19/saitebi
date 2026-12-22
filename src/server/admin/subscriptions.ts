import "server-only";
import type { SubscriptionStatus } from "@/lib/domain";
import { Subscription } from "@/models/subscription";
import { Website } from "@/models/website";
import { grantsAccess } from "@/server/subscription-access";
import { pageOf, type Page } from "./list";
import { ownersOf, type Owner } from "./websites";

export const SUBSCRIPTION_FILTERS = ["all", "active", "trialing", "past_due", "ended"] as const;
export type SubscriptionFilter = (typeof SUBSCRIPTION_FILTERS)[number];

const STATUSES: Record<SubscriptionFilter, readonly SubscriptionStatus[]> = {
  // Unfinished checkouts are not subscriptions yet.
  all: ["active", "trialing", "past_due", "canceled", "expired"],
  active: ["active"],
  trialing: ["trialing"],
  past_due: ["past_due"],
  ended: ["canceled", "expired"],
};

export interface AdminSubscription {
  id: string;
  /** Null when the website was deleted. */
  website: { id: string; name: string } | null;
  owner: Owner | null;
  status: SubscriptionStatus;
  priceMinor: number;
  currency: string;
  cancelAtPeriodEnd: boolean;
  /** Next payment, end of the trial, deadline after a failed payment, or when it ended. */
  date: string | null;
}

export async function listSubscriptions(filter: SubscriptionFilter, page: number): Promise<Page<AdminSubscription>> {
  const { docs, info } = await pageOf(Subscription, { status: { $in: STATUSES[filter] } }, page);
  const [sites, owners] = await Promise.all([
    Website.find({ _id: { $in: docs.map((d) => d.websiteId) } }, { businessName: 1 }).lean(),
    ownersOf(docs.map((d) => d.userId)),
  ]);
  const websites = new Map(sites.map((s) => [String(s._id), { id: String(s._id), name: s.businessName }]));
  return {
    ...info,
    rows: docs.map((d) => {
      const dates = {
        incomplete: null,
        trialing: d.trialEnd,
        active: d.currentPeriodEnd,
        past_due: d.graceUntil,
        canceled: d.canceledAt,
        expired: d.currentPeriodEnd,
      };
      return {
        id: String(d._id),
        website: websites.get(String(d.websiteId)) ?? null,
        owner: owners.get(String(d.userId)) ?? null,
        status: d.status,
        priceMinor: d.priceMinor,
        currency: d.currency,
        cancelAtPeriodEnd: d.live && Boolean(d.cancelAtPeriodEnd),
        date: dates[d.status]?.toISOString() ?? null,
      };
    }),
  };
}

export interface SubscriptionStats {
  counts: Record<Exclude<SubscriptionFilter, "all">, number>;
  /** Monthly recurring revenue: paid subscriptions that will renew, per currency. */
  mrr: { currency: string; minor: number }[];
}

export async function getSubscriptionStats(): Promise<SubscriptionStats> {
  const [byStatus, paying] = await Promise.all([
    Subscription.aggregate<{ _id: SubscriptionStatus; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Subscription.find({ status: "active", cancelAtPeriodEnd: { $ne: true } }).lean(),
  ]);
  const count = (filter: SubscriptionFilter) => byStatus.filter((s) => STATUSES[filter].includes(s._id)).reduce((sum, s) => sum + s.n, 0);
  const mrr = new Map<string, number>();
  for (const sub of paying) if (grantsAccess(sub)) mrr.set(sub.currency, (mrr.get(sub.currency) ?? 0) + sub.priceMinor);
  return {
    counts: { active: count("active"), trialing: count("trialing"), past_due: count("past_due"), ended: count("ended") },
    mrr: [...mrr].map(([currency, minor]) => ({ currency, minor })),
  };
}
