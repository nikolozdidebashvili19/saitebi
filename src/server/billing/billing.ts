import "server-only";
import { Types } from "mongoose";
import { getServerEnv } from "@/lib/env";
import { Subscription, isLiveStatus } from "@/models/subscription";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import { alertOperator } from "@/server/alerts";
import { assertEmailVerified, type SessionUser } from "@/server/access";
import { ApiError } from "@/server/api";
import { getMailer, type Mailer } from "@/server/email/mailer";
import { paymentFailedEmail } from "@/server/email/templates";
import { isDuplicateKey } from "@/server/mongo-error";
import { getPlatformSettings } from "@/server/settings";
import { getOwnedWebsite } from "@/server/websites";
import type { PaymentProvider, ProviderSubscription } from "./provider";

/**
 * Subscriptions, one per website. The payment provider is the source of truth:
 * every status here comes from its API or its signed webhooks, never from the
 * browser.
 */

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** Hosted checkout pages expire after 24 hours. */
const CHECKOUT_REUSE_MS = 23 * 60 * MINUTE_MS;

const siteUrlInApp = (websiteId: string) => `${getServerEnv().BETTER_AUTH_URL}/dashboard/sites/${websiteId}`;

/** Days of free trial this account would get now. Each account has one trial, for one website. */
export async function trialDaysFor(userId: string): Promise<number> {
  const [user, settings] = await Promise.all([User.findById(userId, { trialUsedAt: 1 }).lean(), getPlatformSettings()]);
  return user?.trialUsedAt ? 0 : settings.trialDays;
}

/**
 * Opens a checkout for a website and returns the address of the payment page.
 * The `incomplete` row takes the website's single subscription slot, so
 * repeated clicks and second tabs get the same page, not a second subscription.
 * The caller has checked that the owner agreed to recurring payments.
 */
export async function startCheckout(user: SessionUser, websiteId: string, provider: PaymentProvider): Promise<string> {
  assertEmailVerified(user);
  const site = await getOwnedWebsite(user.id, websiteId);
  if (!site.content) throw new ApiError("conflict", { reason: "no_content" });

  const [{ subscriptionPriceMinor: priceMinor, currency }, trialDays, existing, earlier] = await Promise.all([
    getPlatformSettings(),
    trialDaysFor(user.id),
    Subscription.findOne({ websiteId: site._id, live: true }).lean(),
    Subscription.findOne({ userId: site.userId, provider: provider.name, providerCustomerId: { $type: "string" } }, { providerCustomerId: 1 }).lean(),
  ]);
  if (existing && existing.status !== "incomplete") throw new ApiError("conflict", { reason: "already_subscribed" });

  const now = new Date();
  const offer = { priceMinor, currency, trialDays };
  if (existing?.checkout) {
    const age = now.getTime() - existing.checkout.startedAt.getTime();
    const sameOffer = existing.priceMinor === priceMinor && existing.currency === currency && existing.checkout.trialDays === trialDays;
    if (existing.checkout.url && sameOffer && age < CHECKOUT_REUSE_MS) return existing.checkout.url;
    if (!existing.checkout.url && age < MINUTE_MS) throw new ApiError("conflict", { reason: "checkout_busy" });
  }

  const checkout = { startedAt: now, trialDays, url: null };
  const slot = existing
    ? await Subscription.findOneAndUpdate(
        { _id: existing._id, status: "incomplete", "checkout.startedAt": existing.checkout?.startedAt },
        { $set: { priceMinor, currency, checkout, consentAt: now } },
      ).lean()
    : await Subscription.create({
        userId: site.userId, websiteId: site._id, provider: provider.name, status: "incomplete", priceMinor, currency, checkout, consentAt: now,
      }).catch((error: unknown) => {
        if (isDuplicateKey(error)) return null;
        throw error;
      });
  if (!slot) throw new ApiError("conflict", { reason: "checkout_busy" });

  try {
    const url = await provider.createCheckout({
      ...offer,
      websiteId,
      customerId: earlier?.providerCustomerId ?? null,
      email: user.email,
      name: user.name,
      locale: user.locale,
      returnUrl: `${getServerEnv().BETTER_AUTH_URL}/api/websites/${websiteId}/subscription/return`,
      cancelUrl: siteUrlInApp(websiteId),
    });
    await Subscription.updateOne({ _id: slot._id, "checkout.startedAt": now }, { $set: { "checkout.url": url } });
    return url;
  } catch (error) {
    await Subscription.deleteOne({ _id: slot._id, status: "incomplete", "checkout.startedAt": now });
    throw error;
  }
}

/** The stored row for a provider subscription, linked on first sight; null when it must not exist. */
async function findOrLink(incoming: ProviderSubscription, provider: PaymentProvider) {
  const ids = { provider: provider.name, providerSubscriptionId: incoming.id, providerCustomerId: incoming.customerId };
  const [known, website] = await Promise.all([
    Subscription.findOne({ provider: provider.name, providerSubscriptionId: incoming.id }).lean(),
    Website.findById(incoming.websiteId, { userId: 1 }).lean(),
  ]);
  // Nobody may be billed for a deleted website, even if its cancellation was taken back on the provider's page.
  if (!website && isLiveStatus(incoming.status) && !incoming.cancelAtPeriodEnd) return null;
  if (known) return known;
  if (!website) return null;

  const linked = await Subscription.findOneAndUpdate(
    { websiteId: website._id, status: "incomplete", providerSubscriptionId: null },
    { $set: ids },
    { returnDocument: "after" },
  ).lean();
  if (linked) return linked;
  const live = await Subscription.findOne({ websiteId: website._id, live: true }).lean();
  // The webhook and the owner's return can arrive together: the other one may have just linked it.
  if (live) return live.providerSubscriptionId === incoming.id ? live : null;
  // The checkout row was cleaned up before the owner finished paying.
  const created = await Subscription.create({
    ...ids, userId: website.userId, websiteId: website._id, status: "incomplete", priceMinor: incoming.priceMinor, currency: incoming.currency,
  });
  return created.toObject();
}

/** Marks the account's one trial as used by this subscription. False when another one has already used it. */
async function claimTrial(userId: Types.ObjectId, subscriptionId: string): Promise<boolean> {
  const claimed = await User.updateOne(
    { _id: userId, $or: [{ trialUsedAt: null }, { trialSubscriptionId: subscriptionId }] },
    { $set: { trialUsedAt: new Date(), trialSubscriptionId: subscriptionId } },
  );
  return claimed.matchedCount === 1;
}

export type SyncResult = "applied" | "ignored" | "rejected";

/**
 * Stores the state of a provider subscription. Safe to repeat: it writes the
 * reported state rather than a change, and events older than the last applied
 * one are ignored. For state read from the API, `occurredAt` is the time just
 * before the request.
 */
export async function syncSubscription(
  incoming: ProviderSubscription,
  occurredAt: Date,
  provider: PaymentProvider,
  mailer: Mailer = getMailer(),
): Promise<SyncResult> {
  if (!incoming.websiteId || !Types.ObjectId.isValid(incoming.websiteId)) {
    console.error(`Subscription ${incoming.id} names no website; ignored`);
    return "ignored";
  }
  // The first payment is still being processed; its outcome arrives as another event.
  if (incoming.status === "incomplete") return "ignored";

  if (!isLiveStatus(incoming.status) && !(await Subscription.exists({ provider: provider.name, providerSubscriptionId: incoming.id }))) {
    // The first payment failed, so the checkout page is used up. The next click opens a new one.
    if (incoming.status === "expired") {
      await Subscription.deleteOne({ websiteId: incoming.websiteId, status: "incomplete", providerSubscriptionId: null });
    }
    return "ignored";
  }

  const row = await findOrLink(incoming, provider);
  if (!row) {
    await provider.cancelNow(incoming.id);
    const problem = `Cancelled subscription ${incoming.id}: website ${incoming.websiteId} is gone or already subscribed. Refund it if it was charged.`;
    console.error(problem);
    await alertOperator(`refund:${incoming.id}`, problem);
    return "rejected";
  }
  if (row.status === "incomplete" && incoming.status === "trialing" && !(await claimTrial(row.userId, incoming.id))) {
    // Two checkouts with a free month were open at once. Nothing has been charged yet.
    await provider.cancelNow(incoming.id);
    await Subscription.updateOne({ _id: row._id }, { $set: { status: "canceled", live: false, canceledAt: new Date() } });
    console.warn(`Cancelled subscription ${incoming.id}: the account has already used its free trial`);
    return "rejected";
  }
  if (row.status === "incomplete" && (incoming.priceMinor !== row.priceMinor || incoming.currency !== row.currency || !incoming.taxIncluded)) {
    const problem =
      `Subscription ${incoming.id} costs ${incoming.priceMinor} ${incoming.currency}${incoming.taxIncluded ? "" : " plus tax"}, but the owner agreed to ${row.priceMinor} ${row.currency}. Correct the product's price at ${provider.name}.`;
    console.error(problem);
    await alertOperator("price-mismatch", problem);
  }

  const { gracePeriodDays } = await getPlatformSettings();
  const pastDue = incoming.status === "past_due";
  // Later events about the same unpaid renewal must not extend the grace period.
  const graceUntil = pastDue
    ? (incoming.graceUntil ?? (row.status === "past_due" ? row.graceUntil : null) ?? new Date(occurredAt.getTime() + gracePeriodDays * DAY_MS))
    : null;

  const before = await Subscription.findOneAndUpdate(
    { _id: row._id, $or: [{ lastEventAt: null }, { lastEventAt: { $lte: occurredAt } }] },
    {
      $set: {
        status: incoming.status,
        live: isLiveStatus(incoming.status),
        providerCustomerId: incoming.customerId,
        priceMinor: incoming.priceMinor,
        currency: incoming.currency,
        currentPeriodEnd: incoming.currentPeriodEnd,
        graceUntil,
        cancelAtPeriodEnd: incoming.cancelAtPeriodEnd,
        canceledAt: incoming.canceledAt,
        checkout: null,
        ...(incoming.trial && { trialStart: incoming.trial.start, trialEnd: incoming.trial.end }),
        lastEventAt: occurredAt,
      },
    },
    { returnDocument: "before" },
  ).lean();
  if (!before) return "ignored";

  if (pastDue && before.status !== "past_due" && graceUntil!.getTime() > Date.now()) {
    await notifyPaymentFailed(before.userId, String(before.websiteId), graceUntil!, mailer);
  }
  return "applied";
}

async function notifyPaymentFailed(userId: Types.ObjectId, websiteId: string, graceUntil: Date, mailer: Mailer) {
  try {
    const [user, site] = await Promise.all([User.findById(userId).lean(), Website.findById(websiteId, { businessName: 1 }).lean()]);
    if (user && site) await mailer.send(paymentFailedEmail(user, { siteName: site.businessName, until: graceUntil, url: `${siteUrlInApp(websiteId)}#plan` }));
  } catch (error) {
    // The dashboard shows the same warning, and a failed email must not make the provider resend the event.
    console.error(`Could not email the owner of website ${websiteId} about a failed payment`, error);
  }
}

/** The owner's running subscription with the provider. */
async function ownedSubscription(userId: string, websiteId: string, provider: PaymentProvider) {
  const site = await getOwnedWebsite(userId, websiteId);
  const sub = await Subscription.findOne({ websiteId: site._id, live: true, status: { $ne: "incomplete" } }).lean();
  if (!sub?.providerSubscriptionId || !sub.providerCustomerId || sub.provider !== provider.name) {
    throw new ApiError("conflict", { reason: "no_subscription" });
  }
  return { status: sub.status, id: sub.providerSubscriptionId, customerId: sub.providerCustomerId };
}

/** When the owner returns from the payment page: asks the provider what happened instead of trusting the address. */
export async function confirmCheckout(userId: string, websiteId: string, subscriptionId: string | null, provider: PaymentProvider): Promise<void> {
  await getOwnedWebsite(userId, websiteId);
  const askedAt = new Date();
  const current = await provider.getSubscription(subscriptionId ?? (await ownedSubscription(userId, websiteId, provider)).id);
  if (current.websiteId !== websiteId) throw new ApiError("not_found");
  await syncSubscription(current, askedAt, provider);
}

/**
 * Stops the subscription at the end of the period already paid for (or of the
 * trial), or takes that back. An unpaid one ends at once: there is no paid
 * period left, and the provider would keep trying the card.
 */
export async function setCancellation(userId: string, websiteId: string, cancel: boolean, provider: PaymentProvider): Promise<void> {
  const sub = await ownedSubscription(userId, websiteId, provider);
  const askedAt = new Date();
  const current = cancel && sub.status === "past_due" ? await provider.cancelNow(sub.id) : await provider.setCancelAtPeriodEnd(sub.id, cancel);
  await syncSubscription(current, askedAt, provider);
}

/** Address of the provider's page for a new card, or for invoices and saved cards. */
export async function billingPageUrl(userId: string, websiteId: string, page: "card" | "invoices", provider: PaymentProvider): Promise<string> {
  const sub = await ownedSubscription(userId, websiteId, provider);
  return page === "card"
    ? provider.updateCardUrl(sub.id, `${getServerEnv().BETTER_AUTH_URL}/api/websites/${websiteId}/subscription/return`)
    : provider.portalUrl(sub.customerId, `${siteUrlInApp(websiteId)}#plan`);
}
