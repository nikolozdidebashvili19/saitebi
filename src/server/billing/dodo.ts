import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { SubscriptionStatus } from "@/lib/domain";
import { getServerEnv } from "@/lib/env";
import { ApiError } from "@/server/api";
import type { PaymentProvider, ProviderSubscription, SubscriptionEvent } from "./provider";

/** Dodo Payments (https://docs.dodopayments.com): API client and webhook verification. */

const DAY_MS = 24 * 60 * 60 * 1000;
/** The Standard Webhooks tolerance: older deliveries are treated as replays. */
const WEBHOOK_TOLERANCE_MS = 5 * 60 * 1000;
const HOSTS = { test_mode: "https://test.dodopayments.com", live_mode: "https://live.dodopayments.com" } as const;

const STATUS = {
  pending: "incomplete",
  active: "active",
  past_due: "past_due",
  on_hold: "past_due",
  paused: "past_due",
  cancelled: "canceled",
  failed: "expired",
  expired: "expired",
} as const satisfies Record<string, SubscriptionStatus>;

const date = z.string().transform((value, ctx) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) ctx.addIssue({ code: "custom", message: "invalid date" });
  return parsed;
});

const subscriptionSchema = z
  .object({
    subscription_id: z.string().min(1),
    customer: z.object({ customer_id: z.string().min(1) }),
    status: z.enum(Object.keys(STATUS) as (keyof typeof STATUS)[]),
    metadata: z.record(z.string(), z.unknown()).nullish(),
    recurring_pre_tax_amount: z.number().int().min(0),
    tax_inclusive: z.boolean(),
    currency: z.string().length(3),
    created_at: date,
    next_billing_date: date,
    trial_period_days: z.number().int().min(0),
    cancel_at_next_billing_date: z.boolean(),
    cancelled_at: date.nullish(),
    /** Only in webhooks, and only when a grace period is switched on in Dodo. */
    past_due_ends_at: date.nullish(),
  })
  .transform((s): ProviderSubscription => {
    const websiteId = s.metadata?.websiteId;
    // Dodo has no trial status: the trial runs until the first billing date moves past it.
    const trialEnd = s.created_at.getTime() + s.trial_period_days * DAY_MS;
    const inTrial = s.status === "active" && s.trial_period_days > 0 && s.next_billing_date.getTime() < trialEnd + DAY_MS;
    return {
      id: s.subscription_id,
      customerId: s.customer.customer_id,
      websiteId: typeof websiteId === "string" ? websiteId : null,
      status: inTrial ? "trialing" : STATUS[s.status],
      priceMinor: s.recurring_pre_tax_amount,
      taxIncluded: s.tax_inclusive,
      currency: s.currency,
      trial: inTrial ? { start: s.created_at, end: s.next_billing_date } : null,
      currentPeriodEnd: s.next_billing_date,
      // A paused subscription is not paid for, so it gets no grace period.
      graceUntil: s.status === "paused" ? new Date(0) : (s.past_due_ends_at ?? null),
      cancelAtPeriodEnd: s.cancel_at_next_billing_date,
      canceledAt: s.cancelled_at ?? null,
    };
  });

class DodoPayments implements PaymentProvider {
  readonly name = "dodo";

  constructor(
    private readonly host: string,
    private readonly apiKey: string,
    private readonly productId: string,
  ) {}

  private async call<S extends z.ZodType>(method: "GET" | "POST" | "PATCH", path: string, schema: S, body?: unknown): Promise<z.infer<S>> {
    const response = await fetch(this.host + path, {
      method,
      headers: { authorization: `Bearer ${this.apiKey}`, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Dodo ${method} ${path} failed with ${response.status}: ${(await response.text()).slice(0, 500)}`);
    return schema.parse(await response.json());
  }

  async createCheckout(input: Parameters<PaymentProvider["createCheckout"]>[0]) {
    const session = await this.call("POST", "/checkouts", z.object({ checkout_url: z.url() }), {
      product_cart: [{ product_id: this.productId, quantity: 1 }],
      customer: input.customerId ? { customer_id: input.customerId } : { email: input.email, name: input.name },
      billing_currency: input.currency,
      // Always sent: without it Dodo would use the trial set on the product.
      subscription_data: { trial_period_days: input.trialDays },
      metadata: { websiteId: input.websiteId },
      customization: { force_language: input.locale },
      // The customer record opens the invoices page, so it must stay tied to the confirmed address.
      feature_flags: { allow_customer_editing_email: false, allow_discount_code: false, redirect_immediately: true },
      return_url: input.returnUrl,
      cancel_url: input.cancelUrl,
    });
    return session.checkout_url;
  }

  getSubscription(id: string) {
    return this.call("GET", `/subscriptions/${encodeURIComponent(id)}`, subscriptionSchema);
  }

  setCancelAtPeriodEnd(id: string, cancel: boolean) {
    return this.call("PATCH", `/subscriptions/${encodeURIComponent(id)}`, subscriptionSchema, { cancel_at_next_billing_date: cancel });
  }

  cancelNow(id: string) {
    return this.call("PATCH", `/subscriptions/${encodeURIComponent(id)}`, subscriptionSchema, { status: "cancelled" });
  }

  async updateCardUrl(id: string, returnUrl: string) {
    const result = await this.call("POST", `/subscriptions/${encodeURIComponent(id)}/update-payment-method`, z.object({ payment_link: z.url() }), {
      payment_method: { type: "new", return_url: returnUrl },
    });
    return result.payment_link;
  }

  async portalUrl(customerId: string, returnUrl: string) {
    const query = new URLSearchParams({ return_url: returnUrl });
    const path = `/customers/${encodeURIComponent(customerId)}/customer-portal/session?${query}`;
    return (await this.call("POST", path, z.object({ link: z.url() }))).link;
  }
}

export function getPaymentProvider(): PaymentProvider {
  const env = getServerEnv();
  if (!env.DODO_PAYMENTS_API_KEY || !env.DODO_PAYMENTS_PRODUCT_ID) {
    console.error("Payments are not set up: DODO_PAYMENTS_API_KEY and DODO_PAYMENTS_PRODUCT_ID are required");
    throw new ApiError("conflict", { reason: "payments_unavailable" });
  }
  return new DodoPayments(HOSTS[env.DODO_PAYMENTS_ENVIRONMENT], env.DODO_PAYMENTS_API_KEY, env.DODO_PAYMENTS_PRODUCT_ID);
}

/** Checks a webhook's signature (Standard Webhooks: HMAC-SHA256 over `id.timestamp.body`) and its age. */
export function isGenuineWebhook(headers: Headers, body: string, secret: string, now = Date.now()): boolean {
  const id = headers.get("webhook-id");
  const timestamp = headers.get("webhook-timestamp");
  const signatures = headers.get("webhook-signature");
  if (!id || !timestamp || !signatures || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(now - Number(timestamp) * 1000) > WEBHOOK_TOLERANCE_MS) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest();
  return signatures.split(" ").some((entry) => {
    const [version, value = ""] = entry.split(",");
    const given = Buffer.from(value, "base64");
    return version === "v1" && given.length === expected.length && timingSafeEqual(given, expected);
  });
}

/** Reads a verified webhook. Events about anything but subscriptions return null. */
export function parseWebhook(body: string): SubscriptionEvent | null {
  const event = z.object({ type: z.string(), timestamp: date, data: z.unknown() }).parse(JSON.parse(body));
  if (!event.type.startsWith("subscription.")) return null;
  return { occurredAt: event.timestamp, subscription: subscriptionSchema.parse(event.data) };
}
