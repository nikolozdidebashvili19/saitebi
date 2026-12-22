import "server-only";
import type { Types } from "mongoose";
import { Subscription, type SubscriptionDoc } from "@/models/subscription";
import { ApiError } from "@/server/api";

/** The webhook for a renewal, or for the first payment after a trial, may arrive late; the site stays up in the meantime. */
const RENEWAL_LAG_MS = 2 * 24 * 60 * 60 * 1000;

type AccessFields = Pick<SubscriptionDoc, "status" | "trialEnd" | "currentPeriodEnd" | "graceUntil" | "cancelAtPeriodEnd">;

/** Whether a subscription entitles its website to be online right now. Dates are checked, not only the status. */
export function grantsAccess(sub: AccessFields, now = Date.now()): boolean {
  const after = (date: Date | null | undefined) => Boolean(date && date.getTime() > now);
  switch (sub.status) {
    case "trialing":
      if (!sub.trialEnd) return false;
      return sub.trialEnd.getTime() + (sub.cancelAtPeriodEnd ? 0 : RENEWAL_LAG_MS) > now;
    case "active":
      if (!sub.currentPeriodEnd) return !sub.cancelAtPeriodEnd;
      return sub.currentPeriodEnd.getTime() + (sub.cancelAtPeriodEnd ? 0 : RENEWAL_LAG_MS) > now;
    case "past_due":
      return after(sub.graceUntil);
    default:
      return false;
  }
}

export async function hasActiveSubscription(websiteId: Types.ObjectId): Promise<boolean> {
  const sub = await Subscription.findOne({ websiteId, live: true }).lean();
  return sub !== null && grantsAccess(sub);
}

/** The account's websites with an active subscription or trial. */
export async function subscribedWebsiteIds(userId: Types.ObjectId): Promise<Types.ObjectId[]> {
  const subs = await Subscription.find({ userId, live: true }).lean();
  return subs.filter((sub) => grantsAccess(sub)).map((sub) => sub.websiteId);
}

/**
 * Owners build their website for free. Once it has had a subscription, AI
 * works only while that subscription is active.
 */
export async function assertAiIncluded(websiteId: Types.ObjectId): Promise<void> {
  const subs = await Subscription.find({ websiteId, status: { $ne: "incomplete" } }).lean();
  if (subs.length && !subs.some((sub) => grantsAccess(sub))) throw new ApiError("conflict", { reason: "subscription_required" });
}

export async function assertSubscriptionActive(websiteId: Types.ObjectId): Promise<void> {
  if (!(await hasActiveSubscription(websiteId))) throw new ApiError("conflict", { reason: "subscription_required" });
}
