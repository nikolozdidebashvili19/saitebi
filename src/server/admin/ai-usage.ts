import "server-only";
import type { Types } from "mongoose";
import type { AiOperation } from "@/lib/domain";
import { usagePeriod } from "@/lib/period";
import { AiUsage } from "@/models/ai-usage";
import { Website } from "@/models/website";
import { countedUsage } from "@/server/ai-usage";
import { getPlatformSettings } from "@/server/settings";
import { ownersOf, type Owner } from "./websites";

/** Websites and accounts listed per table. */
const TOP = 20;
/** Share of a monthly allowance from which a website counts as close to its limit. */
const NEAR_LIMIT = 0.8;

export interface UsageTotals {
  requests: number;
  failed: number;
  costMicroUsd: number;
}
/** `name` is null for a deleted website. */
export type UsageBySite = UsageTotals & { website: { id: string; name: string | null }; owner: Owner | null };
export type UsageByUser = UsageTotals & { userId: string; email: string | null };
export interface NearLimit {
  website: { id: string; name: string };
  owner: Owner | null;
  operation: Exclude<AiOperation, "generation">;
  used: number;
  limit: number;
}

export interface AiReport extends UsageTotals {
  /** Websites that used AI. */
  websites: number;
  spendCapUsd: number;
  bySite: UsageBySite[];
  byUser: UsageByUser[];
  /** Null for past months, whose limits no longer matter. */
  nearLimit: NearLimit[] | null;
}

const TOTALS = {
  requests: { $sum: 1 },
  failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
  costMicroUsd: { $sum: "$estimatedCostMicroUsd" },
};
const NO_USAGE: UsageTotals = { requests: 0, failed: 0, costMicroUsd: 0 };
const totalsOf = ({ requests, failed, costMicroUsd }: UsageTotals): UsageTotals => ({ requests, failed, costMicroUsd });

const topBy = (period: string, field: "$websiteId" | "$userId") =>
  AiUsage.aggregate<UsageTotals & { _id: Types.ObjectId; userId: Types.ObjectId }>([
    { $match: { period } },
    { $group: { _id: field, userId: { $first: "$userId" }, ...TOTALS } },
    { $sort: { costMicroUsd: -1, _id: 1 } },
    { $limit: TOP },
  ]);

/** AI requests and estimated cost of one month (`YYYY-MM`). */
export async function getAiReport(period: string): Promise<AiReport> {
  const settings = await getPlatformSettings();
  const limits = { edit: settings.aiLimits.edit, major_edit: settings.aiLimits.major_edit };
  const [totals, siteIds, sites, users, near] = await Promise.all([
    AiUsage.aggregate<UsageTotals>([{ $match: { period } }, { $group: { _id: null, ...TOTALS } }]),
    AiUsage.distinct("websiteId", { period }),
    topBy(period, "$websiteId"),
    topBy(period, "$userId"),
    period === usagePeriod()
      ? AiUsage.aggregate<{ _id: { websiteId: Types.ObjectId; operation: NearLimit["operation"] }; userId: Types.ObjectId; used: number }>([
          { $match: { period, ...countedUsage() } },
          { $group: { _id: { websiteId: "$websiteId", operation: "$operation" }, userId: { $first: "$userId" }, used: { $sum: 1 } } },
          { $match: { $or: Object.entries(limits).map(([operation, limit]) => ({ "_id.operation": operation, used: { $gte: limit * NEAR_LIMIT } })) } },
          { $sort: { used: -1, _id: 1 } },
          { $limit: TOP },
        ])
      : null,
  ]);

  const listed = [...sites.map((s) => s._id), ...(near ?? []).map((n) => n._id.websiteId)];
  const [found, owners] = await Promise.all([
    Website.find({ _id: { $in: listed } }, { businessName: 1 }).lean(),
    ownersOf([...sites, ...users, ...(near ?? [])].map((row) => row.userId)),
  ]);
  const names = new Map(found.map((s) => [String(s._id), s.businessName]));

  return {
    ...totalsOf(totals[0] ?? NO_USAGE),
    websites: siteIds.length,
    spendCapUsd: settings.aiMonthlySpendCapUsd,
    bySite: sites.map((s) => ({
      ...totalsOf(s),
      website: { id: String(s._id), name: names.get(String(s._id)) ?? null },
      owner: owners.get(String(s.userId)) ?? null,
    })),
    byUser: users.map((u) => ({ ...totalsOf(u), userId: String(u._id), email: owners.get(String(u._id))?.email ?? null })),
    nearLimit:
      near?.flatMap(({ _id: { websiteId, operation }, userId, used }) => {
        const name = names.get(String(websiteId));
        if (name === undefined) return [];
        return [{ website: { id: String(websiteId), name }, owner: owners.get(String(userId)) ?? null, operation, used, limit: limits[operation] }];
      }) ?? null,
  };
}

/** This month's AI requests and cost of one website or account. */
export async function getUsageTotals(of: { websiteId: Types.ObjectId } | { userId: Types.ObjectId }): Promise<UsageTotals> {
  const [totals] = await AiUsage.aggregate<UsageTotals>([{ $match: { period: usagePeriod(), ...of } }, { $group: { _id: null, ...TOTALS } }]);
  return totalsOf(totals ?? NO_USAGE);
}
