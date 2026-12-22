import "server-only";
import { getServerEnv } from "@/lib/env";
import { Subscription } from "@/models/subscription";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import { getMailer, type Mailer } from "@/server/email/mailer";
import { trialEndingEmail } from "@/server/email/templates";
import { syncSubscription } from "./billing";
import type { PaymentProvider } from "./provider";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const REMIND_BEFORE_MS = 3 * DAY_MS;
/** Renewal webhooks normally arrive within minutes of the period's end. */
const OVERDUE_MS = 6 * HOUR_MS;
const BATCH = 200;

/** Emails owners whose free month ends within three days and will turn into a paid one. */
async function remindBeforeTrialEnds(mailer: Mailer): Promise<number> {
  const now = Date.now();
  const due = await Subscription.find({
    status: "trialing",
    trialEnd: { $gt: new Date(now), $lte: new Date(now + REMIND_BEFORE_MS) },
    cancelAtPeriodEnd: false,
    trialReminderAt: null,
  })
    .limit(BATCH)
    .lean();

  let sent = 0;
  for (const sub of due) {
    // Claimed first, so two overlapping runs never send the email twice.
    const claimed = await Subscription.updateOne({ _id: sub._id, trialReminderAt: null }, { $set: { trialReminderAt: new Date() } });
    if (!claimed.modifiedCount) continue;
    try {
      const [user, site] = await Promise.all([User.findById(sub.userId).lean(), Website.findById(sub.websiteId, { businessName: 1 }).lean()]);
      if (!user || !site) continue;
      await mailer.send(
        trialEndingEmail(user, {
          siteName: site.businessName,
          trialEnd: sub.trialEnd!,
          priceMinor: sub.priceMinor,
          currency: sub.currency,
          url: `${getServerEnv().BETTER_AUTH_URL}/dashboard/sites/${String(sub.websiteId)}#plan`,
        }),
      );
      sent++;
    } catch (error) {
      console.error(`Could not send the trial reminder for subscription ${String(sub._id)}`, error);
      await Subscription.updateOne({ _id: sub._id }, { $set: { trialReminderAt: null } });
    }
  }
  return sent;
}

/** Asks the provider about subscriptions whose period ended without news, in case a webhook was lost. */
async function refreshOverdue(provider: PaymentProvider, mailer: Mailer): Promise<number> {
  const overdue = { $lt: new Date(Date.now() - OVERDUE_MS) };
  const due = await Subscription.find({
    provider: provider.name,
    providerSubscriptionId: { $type: "string" },
    $or: [
      { status: "trialing", trialEnd: overdue },
      { status: "active", currentPeriodEnd: overdue },
      { status: "past_due", updatedAt: { $lt: new Date(Date.now() - DAY_MS) } },
    ],
  })
    .sort({ updatedAt: 1 })
    .limit(BATCH)
    .lean();

  let refreshed = 0;
  for (const sub of due) {
    try {
      const askedAt = new Date();
      await syncSubscription(await provider.getSubscription(sub.providerSubscriptionId!), askedAt, provider, mailer);
      refreshed++;
    } catch (error) {
      console.error(`Could not refresh subscription ${sub.providerSubscriptionId}`, error);
    }
  }
  return refreshed;
}

/** Daily upkeep, started by the scheduler through /api/cron/billing. */
export async function runBillingTasks(provider: PaymentProvider, mailer: Mailer = getMailer()) {
  const refreshed = await refreshOverdue(provider, mailer);
  const reminded = await remindBeforeTrialEnds(mailer);
  const { deletedCount: abandoned } = await Subscription.deleteMany({
    status: "incomplete",
    providerSubscriptionId: null,
    "checkout.startedAt": { $lt: new Date(Date.now() - 2 * DAY_MS) },
  });
  return { refreshed, reminded, abandoned };
}
