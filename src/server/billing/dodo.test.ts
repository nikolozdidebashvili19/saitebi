import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isGenuineWebhook, parseWebhook } from "./dodo";

const KEY = Buffer.from("a-test-signing-key-of-32-bytes!!").toString("base64");
const SECRET = `whsec_${KEY}`;
const now = Date.UTC(2027, 0, 5, 12);
const seconds = (ms = now) => String(Math.floor(ms / 1000));

function signed(body: string, { id = "msg_1", at = seconds(), key = KEY } = {}) {
  const signature = createHmac("sha256", Buffer.from(key, "base64")).update(`${id}.${at}.${body}`).digest("base64");
  return new Headers({ "webhook-id": id, "webhook-timestamp": at, "webhook-signature": `v1,${signature}` });
}

describe("webhook signatures", () => {
  const body = '{"type":"subscription.active"}';

  it("accepts a genuine webhook, also while the key is being rotated", () => {
    expect(isGenuineWebhook(signed(body), body, SECRET, now)).toBe(true);
    const headers = signed(body);
    headers.set("webhook-signature", `v1,AAAA v2,abc ${headers.get("webhook-signature")}`);
    expect(isGenuineWebhook(headers, body, SECRET, now)).toBe(true);
  });

  it("matches the example published in the Standard Webhooks specification", () => {
    const headers = new Headers({
      "webhook-id": "msg_p5jXN8AQM9LWM0D4loKWxJek",
      "webhook-timestamp": "1614265330",
      "webhook-signature": "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
    });
    expect(isGenuineWebhook(headers, '{"test": 2432232314}', "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw", 1614265330_000)).toBe(true);
  });

  it("rejects forged, altered and old webhooks", () => {
    const otherKey = Buffer.from("some-other-key-of-32-bytes-long!").toString("base64");
    expect(isGenuineWebhook(signed(body, { key: otherKey }), body, SECRET, now)).toBe(false);
    expect(isGenuineWebhook(signed(body), body.replace("active", "renewed"), SECRET, now)).toBe(false);
    expect(isGenuineWebhook(signed(body, { at: seconds(now - 6 * 60_000) }), body, SECRET, now)).toBe(false);
    expect(isGenuineWebhook(signed(body, { at: seconds(now + 6 * 60_000) }), body, SECRET, now)).toBe(false);
    for (const name of ["webhook-id", "webhook-timestamp", "webhook-signature"]) {
      const headers = signed(body);
      headers.delete(name);
      expect(isGenuineWebhook(headers, body, SECRET, now)).toBe(false);
    }
  });
});

describe("reading webhooks", () => {
  const data = {
    payload_type: "Subscription",
    subscription_id: "sub_1",
    customer: { customer_id: "cus_1", email: "a@example.test", name: "a", metadata: {}, phone_number: null },
    status: "active",
    metadata: { websiteId: "6b2a968a8ccf2610caba317c" },
    recurring_pre_tax_amount: 5000,
    tax_inclusive: true,
    currency: "GEL",
    created_at: "2027-01-05T12:00:00Z",
    previous_billing_date: "2027-01-05T12:00:00Z",
    next_billing_date: "2027-02-04T12:00:00Z",
    trial_period_days: 30,
    cancel_at_next_billing_date: false,
    cancelled_at: null,
  };
  const event = (changes = {}, type = "subscription.active") =>
    parseWebhook(JSON.stringify({ business_id: "b", type, timestamp: "2027-01-05T12:00:05Z", data: { ...data, ...changes } }));

  it("recognises the free trial until the first renewal", () => {
    expect(event()?.subscription).toMatchObject({ id: "sub_1", customerId: "cus_1", websiteId: data.metadata.websiteId, status: "trialing", priceMinor: 5000, taxIncluded: true });
    expect(event()?.subscription.trial?.end.toISOString()).toBe("2027-02-04T12:00:00.000Z");
    expect(event({ next_billing_date: "2027-03-04T12:00:00Z" })?.subscription).toMatchObject({ status: "active", trial: null });
    expect(event({ trial_period_days: 0 })?.subscription).toMatchObject({ status: "active", trial: null });
  });

  it("maps the other states", () => {
    const status = (value: string) => event({ status: value })?.subscription.status;
    expect(["pending", "past_due", "on_hold", "paused", "cancelled", "failed", "expired"].map(status)).toEqual([
      "incomplete", "past_due", "past_due", "past_due", "canceled", "expired", "expired",
    ]);
  });

  it("ignores other events and refuses unknown shapes", () => {
    expect(event({}, "payment.succeeded")).toBeNull();
    expect(() => event({ status: "something_new" })).toThrow();
    expect(() => event({ next_billing_date: "soon" })).toThrow();
  });
});
