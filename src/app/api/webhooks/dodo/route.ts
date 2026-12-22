import { requireEnv } from "@/lib/env";
import { ApiError, DEFAULT_MAX_BODY_BYTES, jsonOk, route } from "@/server/api";
import { syncSubscription } from "@/server/billing/billing";
import { getPaymentProvider, isGenuineWebhook, parseWebhook } from "@/server/billing/dodo";
import { connectDb } from "@/server/db";

/**
 * POST — subscription events from Dodo Payments. Anything without a valid
 * signature is refused. A failure answers with an error so Dodo sends the
 * event again.
 */
export const POST = route(async (request: Request) => {
  if (Number(request.headers.get("content-length") ?? 0) > DEFAULT_MAX_BODY_BYTES) throw new ApiError("payload_too_large");
  const body = await request.text();
  if (body.length > DEFAULT_MAX_BODY_BYTES) throw new ApiError("payload_too_large");
  if (!isGenuineWebhook(request.headers, body, requireEnv("DODO_PAYMENTS_WEBHOOK_KEY"))) throw new ApiError("unauthorized");

  const event = parseWebhook(body);
  if (!event) return jsonOk({ result: "ignored" });
  await connectDb();
  return jsonOk({ result: await syncSubscription(event.subscription, event.occurredAt, getPaymentProvider()) });
});
