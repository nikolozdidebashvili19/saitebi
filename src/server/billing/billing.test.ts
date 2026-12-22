import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Subscription } from "@/models/subscription";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import type { SessionUser } from "@/server/access";
import { reserveAiUsage } from "@/server/ai-usage";
import type { EmailMessage, Mailer } from "@/server/email/mailer";
import { hasActiveSubscription } from "@/server/subscription-access";
import { deleteOwnedWebsite } from "@/server/websites";
import { setupTestDatabase } from "@/test/mongo";
import { billingPageUrl, confirmCheckout, setCancellation, startCheckout, syncSubscription, trialDaysFor } from "./billing";
import type { CheckoutInput, PaymentProvider, ProviderSubscription } from "./provider";
import { runBillingTasks } from "./tasks";

vi.mock("@/lib/env", () => ({ getServerEnv: () => ({ BETTER_AUTH_URL: "https://app.test" }) }));

setupTestDatabase();

const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);

/** Stands in for Dodo: remembers subscriptions and what was asked of it. */
class FakeProvider implements PaymentProvider {
  readonly name = "dodo";
  checkouts: CheckoutInput[] = [];
  cancelled: string[] = [];
  subs = new Map<string, ProviderSubscription>();
  fail = false;

  async createCheckout(input: CheckoutInput) {
    if (this.fail) throw new Error("provider down");
    this.checkouts.push(input);
    return `https://pay.test/${this.checkouts.length}`;
  }
  async getSubscription(id: string) {
    const sub = this.subs.get(id);
    if (!sub) throw new Error("404");
    return sub;
  }
  private change(id: string, changes: Partial<ProviderSubscription>) {
    const next = { ...this.subs.get(id)!, ...changes };
    this.subs.set(id, next);
    return next;
  }
  async setCancelAtPeriodEnd(id: string, cancel: boolean) {
    return this.change(id, { cancelAtPeriodEnd: cancel });
  }
  async cancelNow(id: string) {
    this.cancelled.push(id);
    return this.change(id, { status: "canceled", canceledAt: new Date() });
  }
  async updateCardUrl(id: string, returnUrl: string) {
    return `https://pay.test/card/${id}?${returnUrl}`;
  }
  async portalUrl(customerId: string) {
    return `https://pay.test/portal/${customerId}`;
  }
}

let provider: FakeProvider;
let sent: EmailMessage[];
const mailer: Mailer = { send: async (m) => void sent.push(m) };
beforeEach(() => {
  provider = new FakeProvider();
  sent = [];
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

let people = 0;
async function owner(): Promise<SessionUser> {
  const user = await User.create({ email: `owner${++people}@example.test`, name: "ნინო", locale: "ka" });
  return { id: String(user._id), email: user.email, name: "ნინო", emailVerified: true, role: "user", status: "active", locale: "ka" };
}
async function website(user: SessionUser, content: object | null = { sections: [] }) {
  return String((await Website.create({ userId: user.id, businessName: "სალონი ნინო", businessType: "beauty_salon", status: "ready", content }))._id);
}
function reported(websiteId: string, changes: Partial<ProviderSubscription> = {}): ProviderSubscription {
  const sub: ProviderSubscription = {
    id: "sub_1", customerId: "cus_1", websiteId, status: "trialing", priceMinor: 5000, taxIncluded: true, currency: "GEL",
    trial: { start: new Date(), end: inDays(30) }, currentPeriodEnd: inDays(30), graceUntil: null, cancelAtPeriodEnd: false, canceledAt: null, ...changes,
  };
  provider.subs.set(sub.id, sub);
  return sub;
}
const paid = (websiteId: string, changes: Partial<ProviderSubscription> = {}) => reported(websiteId, { status: "active", trial: null, ...changes });
const sync = (sub: ProviderSubscription, at = new Date()) => syncSubscription(sub, at, provider, mailer);
const rows = (websiteId: string) => Subscription.find({ websiteId }).lean();
const active = (websiteId: string) => hasActiveSubscription(new Types.ObjectId(websiteId));

/** An owner whose website is in its free month. */
async function subscribed() {
  const user = await owner();
  const id = await website(user);
  await startCheckout(user, id, provider);
  expect(await sync(reported(id), ago(60))).toBe("applied");
  return { user, id };
}

describe("starting a subscription", () => {
  it("opens a checkout with the free trial and gives no access before the provider confirms", async () => {
    const user = await owner();
    const id = await website(user);
    expect(await startCheckout(user, id, provider)).toBe("https://pay.test/1");
    expect(provider.checkouts[0]).toMatchObject({ websiteId: id, email: user.email, currency: "GEL", trialDays: 30, customerId: null });
    const [row] = await rows(id);
    expect(row).toMatchObject({ status: "incomplete", priceMinor: 5000 });
    expect(row.consentAt).toBeInstanceOf(Date);
    expect(await active(id)).toBe(false);
  });

  it("reuses the open payment page, also for simultaneous clicks", async () => {
    const user = await owner();
    const id = await website(user);
    const results = await Promise.allSettled([1, 2, 3].map(() => startCheckout(user, id, provider)));
    expect(results.some((r) => r.status === "fulfilled")).toBe(true);
    await startCheckout(user, id, provider);
    expect(provider.checkouts).toHaveLength(1);
    expect(await rows(id)).toHaveLength(1);
  });

  it("opens a new page once the old one is out of date", async () => {
    const user = await owner();
    const id = await website(user);
    await startCheckout(user, id, provider);
    await Subscription.updateOne({ websiteId: id }, { "checkout.startedAt": ago(24 * 60) });
    expect(await startCheckout(user, id, provider)).toBe("https://pay.test/2");
    await User.updateOne({ _id: user.id }, { trialUsedAt: new Date() });
    await startCheckout(user, id, provider);
    expect(provider.checkouts[2].trialDays).toBe(0);
  });

  it("frees the website again when the provider is down", async () => {
    const user = await owner();
    const id = await website(user);
    provider.fail = true;
    await expect(startCheckout(user, id, provider)).rejects.toThrow("provider down");
    expect(await rows(id)).toHaveLength(0);
  });

  it("refuses strangers, unconfirmed emails, empty websites and second subscriptions", async () => {
    const { user, id } = await subscribed();
    await expect(startCheckout(await owner(), id, provider)).rejects.toMatchObject({ code: "not_found" });
    await expect(startCheckout({ ...user, emailVerified: false }, id, provider)).rejects.toMatchObject({ details: { reason: "email_not_verified" } });
    await expect(startCheckout(user, await website(user, null), provider)).rejects.toMatchObject({ details: { reason: "no_content" } });
    await expect(startCheckout(user, id, provider)).rejects.toMatchObject({ details: { reason: "already_subscribed" } });
  });
});

describe("provider events", () => {
  it("starts the trial, and a repeated event changes nothing", async () => {
    const { user, id } = await subscribed();
    expect(await active(id)).toBe(true);
    const before = await rows(id);
    expect(before[0]).toMatchObject({ status: "trialing", providerSubscriptionId: "sub_1", checkout: null });
    await sync(provider.subs.get("sub_1")!, ago(60));
    expect((await rows(id)).map((r) => ({ ...r, updatedAt: null, lastEventAt: null }))).toEqual(before.map((r) => ({ ...r, updatedAt: null, lastEventAt: null })));
    expect(await trialDaysFor(user.id)).toBe(0);
  });

  it("does not let a late event undo a newer one", async () => {
    const { id } = await subscribed();
    await sync(paid(id, { status: "canceled" }), ago(5));
    expect(await sync(reported(id), ago(30))).toBe("ignored");
    expect(await active(id)).toBe(false);
  });

  it("links one subscription when the webhook and the owner's return arrive together", async () => {
    const user = await owner();
    const id = await website(user);
    await startCheckout(user, id, provider);
    const sub = reported(id);
    await Promise.allSettled([sync(sub), confirmCheckout(user.id, id, "sub_1", provider), sync(sub), sync(sub)]);
    expect(provider.cancelled).toEqual([]);
    expect(await rows(id)).toHaveLength(1);
    expect(await active(id)).toBe(true);
  });

  it("cancels a second subscription for the same website", async () => {
    const { id } = await subscribed();
    expect(await sync(paid(id, { id: "sub_2" }))).toBe("rejected");
    expect(provider.cancelled).toEqual(["sub_2"]);
    expect(await sync(provider.subs.get("sub_2")!)).toBe("ignored");
    expect(await active(id)).toBe(true);
  });

  it("gives an account one free trial, even with two checkouts open", async () => {
    const user = await owner();
    const [a, b] = [await website(user), await website(user)];
    await startCheckout(user, a, provider);
    await startCheckout(user, b, provider);
    expect(await sync(reported(a, { id: "sub_a" }))).toBe("applied");
    expect(await sync(reported(b, { id: "sub_b" }))).toBe("rejected");
    expect(provider.cancelled).toEqual(["sub_b"]);
    expect(await active(b)).toBe(false);
    await startCheckout(user, b, provider);
    expect(provider.checkouts.at(-1)).toMatchObject({ trialDays: 0, customerId: "cus_1" });
    expect(await sync(paid(b, { id: "sub_c" }))).toBe("applied");
    expect(await active(b)).toBe(true);
  });

  it("ignores events without a website and cancels those for a deleted one", async () => {
    expect(await sync(reported("nonsense"))).toBe("ignored");
    expect(await sync(reported(String(new Types.ObjectId())))).toBe("rejected");
    expect(provider.cancelled).toEqual(["sub_1"]);
  });

  it("lets the owner try again after a declined first payment", async () => {
    const user = await owner();
    const id = await website(user);
    await startCheckout(user, id, provider);
    expect(await sync(reported(id, { status: "incomplete", trial: null }))).toBe("ignored");
    await sync(reported(id, { status: "expired", trial: null }));
    expect(await startCheckout(user, id, provider)).toBe("https://pay.test/2");
  });
});

describe("failed payments", () => {
  it("keeps the website online for the grace period, warns once, then takes it down", async () => {
    const { id } = await subscribed();
    await sync(paid(id, { status: "past_due" }), ago(30));
    expect(await active(id)).toBe(true);
    const [{ graceUntil }] = await rows(id);
    expect(graceUntil!.getTime()).toBeCloseTo(ago(30).getTime() + 7 * DAY, -4);

    await sync(paid(id, { status: "past_due" }), ago(1));
    expect((await rows(id))[0].graceUntil).toEqual(graceUntil);
    expect(sent).toHaveLength(1);
    expect(sent[0].text).toContain(`https://app.test/dashboard/sites/${id}#plan`);

    await Subscription.updateOne({ websiteId: id }, { graceUntil: ago(1) });
    expect(await active(id)).toBe(false);
    await sync(paid(id));
    expect(await active(id)).toBe(true);
    expect((await rows(id))[0].graceUntil).toBeNull();
  });

  it("uses the provider's own deadline when it has one", async () => {
    const { id } = await subscribed();
    const until = inDays(3);
    await sync(paid(id, { status: "past_due", graceUntil: until }));
    expect((await rows(id))[0].graceUntil).toEqual(until);
  });
});

describe("the owner's actions", () => {
  it("cancels at the end of the trial and can take it back", async () => {
    const { user, id } = await subscribed();
    await setCancellation(user.id, id, true, provider);
    expect((await rows(id))[0]).toMatchObject({ status: "trialing", cancelAtPeriodEnd: true });
    expect(await active(id)).toBe(true);
    await setCancellation(user.id, id, false, provider);
    expect((await rows(id))[0].cancelAtPeriodEnd).toBe(false);
  });

  it("ends an unpaid subscription at once", async () => {
    const { user, id } = await subscribed();
    await sync(paid(id, { status: "past_due" }), ago(5));
    await setCancellation(user.id, id, true, provider);
    expect((await rows(id))[0]).toMatchObject({ status: "canceled", live: false });
    expect(await active(id)).toBe(false);
  });

  it("keeps other people out", async () => {
    const { id } = await subscribed();
    const stranger = await owner();
    await expect(setCancellation(stranger.id, id, true, provider)).rejects.toMatchObject({ code: "not_found" });
    await expect(billingPageUrl(stranger.id, id, "invoices", provider)).rejects.toMatchObject({ code: "not_found" });
    await expect(confirmCheckout(stranger.id, id, "sub_1", provider)).rejects.toMatchObject({ code: "not_found" });
    const own = await website(stranger);
    await expect(confirmCheckout(stranger.id, own, "sub_1", provider)).rejects.toMatchObject({ code: "not_found" });
    expect(await active(own)).toBe(false);
  });

  it("allows deleting a website only once its subscription is cancelled, and never bills it again", async () => {
    const { user, id } = await subscribed();
    await expect(deleteOwnedWebsite(user.id, id)).rejects.toMatchObject({ details: { reason: "subscription_active" } });
    await setCancellation(user.id, id, true, provider);
    await deleteOwnedWebsite(user.id, id);
    expect(await sync(reported(id, { cancelAtPeriodEnd: true }))).toBe("applied");
    expect(await sync(reported(id, { cancelAtPeriodEnd: false }))).toBe("rejected");
    expect(provider.cancelled).toEqual(["sub_1"]);
  });

  it("includes AI while building and while subscribed, but not after the subscription ends", async () => {
    const user = await owner();
    const id = await website(user);
    const edit = async () => reserveAiUsage({ userId: user.id, websiteId: id, operation: "edit" });
    await edit();
    await startCheckout(user, id, provider);
    await edit();
    await sync(reported(id), ago(5));
    await sync(paid(id, { status: "canceled" }));
    await expect(edit()).rejects.toMatchObject({ details: { reason: "subscription_required" } });
  });
});

describe("daily tasks", () => {
  it("reminds once before the free month ends, and not after a cancellation", async () => {
    const { user, id } = await subscribed();
    expect(await runBillingTasks(provider, mailer)).toMatchObject({ reminded: 0 });
    await Subscription.updateOne({ websiteId: id }, { trialEnd: inDays(2), cancelAtPeriodEnd: true });
    expect(await runBillingTasks(provider, mailer)).toMatchObject({ reminded: 0 });
    await Subscription.updateOne({ websiteId: id }, { cancelAtPeriodEnd: false });
    await Promise.all([runBillingTasks(provider, mailer), runBillingTasks(provider, mailer)]);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: user.email });
    expect(sent[0].text).toContain("50");
  });

  it("tries the reminder again when the email could not be sent", async () => {
    const { id } = await subscribed();
    await Subscription.updateOne({ websiteId: id }, { trialEnd: inDays(2) });
    const broken: Mailer = { send: async () => Promise.reject(new Error("mail down")) };
    expect(await runBillingTasks(provider, broken)).toMatchObject({ reminded: 0 });
    expect(await runBillingTasks(provider, mailer)).toMatchObject({ reminded: 1 });
  });

  it("catches up on a lost webhook and clears abandoned checkouts", async () => {
    const { id } = await subscribed();
    await Subscription.updateOne({ websiteId: id }, { trialEnd: inDays(-1) });
    paid(id);
    const user = await owner();
    const other = await website(user);
    await startCheckout(user, other, provider);
    await Subscription.updateOne({ websiteId: other }, { "checkout.startedAt": inDays(-3) });
    expect(await runBillingTasks(provider, mailer)).toEqual({ refreshed: 1, reminded: 0, abandoned: 1 });
    expect((await rows(id))[0].status).toBe("active");
    expect(await rows(other)).toHaveLength(0);
  });
});
