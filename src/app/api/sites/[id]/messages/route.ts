import { jsonOk, parseJson, route } from "@/server/api";
import { siteMessageSchema } from "@/lib/validation/site-message";
import { connectDb } from "@/server/db";
import { clientIp, receiveSiteMessage } from "@/server/site-messages";

type Context = { params: Promise<{ id: string }> };

/**
 * Public endpoint for contact and booking forms on published sites. No login:
 * protected by validation, a honeypot, a minimum fill time and rate limits.
 */
export const POST = route(async (request: Request, { params }: Context) => {
  const { id } = await params;
  await connectDb();
  // Schema checked again inside receiveSiteMessage; here it caps size and rejects malformed JSON early.
  const input = await parseJson(request, siteMessageSchema, 10_000);
  await receiveSiteMessage(id, input, clientIp(request.headers));
  // Same answer for stored and dropped (spam) submissions, so bots learn nothing.
  return jsonOk({ received: true }, { status: 201 });
});
