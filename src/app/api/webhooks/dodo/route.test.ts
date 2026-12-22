import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { syncSubscription } from "@/server/billing/billing";
import { POST } from "./route";

const KEY = Buffer.from("a-test-signing-key-of-32-bytes!!").toString("base64");

vi.mock("@/lib/env", () => ({
  requireEnv: () => `whsec_${KEY}`,
  getServerEnv: () => ({ DODO_PAYMENTS_ENVIRONMENT: "test_mode", DODO_PAYMENTS_API_KEY: "k", DODO_PAYMENTS_PRODUCT_ID: "p" }),
}));
vi.mock("@/server/db", () => ({ connectDb: async () => {} }));
vi.mock("@/server/billing/billing", () => ({ syncSubscription: vi.fn(async () => "applied") }));

const body = JSON.stringify({
  type: "subscription.active",
  timestamp: "2027-01-05T12:00:05Z",
  data: {
    subscription_id: "sub_1", customer: { customer_id: "cus_1" }, status: "active", metadata: { websiteId: "w" }, recurring_pre_tax_amount: 5000,
    tax_inclusive: true, currency: "GEL", created_at: "2027-01-05T12:00:00Z", next_billing_date: "2027-02-04T12:00:00Z", trial_period_days: 30,
    cancel_at_next_billing_date: false,
  },
});
function send(text: string, key = KEY) {
  const at = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", Buffer.from(key, "base64")).update(`msg_1.${at}.${text}`).digest("base64");
  return POST(
    new Request("https://app.test/api/webhooks/dodo", {
      method: "POST",
      body: text,
      headers: { "webhook-id": "msg_1", "webhook-timestamp": at, "webhook-signature": `v1,${signature}` },
    }),
  );
}

beforeEach(() => vi.mocked(syncSubscription).mockClear());

describe("POST /api/webhooks/dodo", () => {
  it("applies a genuine event", async () => {
    expect((await send(body)).status).toBe(200);
    expect(syncSubscription).toHaveBeenCalledOnce();
  });

  it("refuses forged and oversized requests before reading them", async () => {
    expect((await send(body, Buffer.from("forged-key").toString("base64"))).status).toBe(401);
    expect((await POST(new Request("https://app.test/api/webhooks/dodo", { method: "POST", body }))).status).toBe(401);
    expect((await send("x".repeat(200_000))).status).toBe(413);
    expect(syncSubscription).not.toHaveBeenCalled();
  });

  it("answers with an error when the event could not be stored, so it is sent again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(syncSubscription).mockRejectedValueOnce(new Error("database down"));
    expect((await send(body)).status).toBe(500);
  });
});
