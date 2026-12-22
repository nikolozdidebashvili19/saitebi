import { z } from "zod";
import { jsonOk, parseJson, route } from "@/server/api";
import { billingPageUrl } from "@/server/billing/billing";
import { getPaymentProvider } from "@/server/billing/dodo";
import { requireUser } from "@/server/session";

const schema = z.object({ page: z.enum(["card", "invoices"]) });

/** POST { page } — returns the address of the provider's page for changing the card or reading invoices. */
export const POST = route(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;
  const { page } = await parseJson(request, schema, 1_000);
  return jsonOk({ url: await billingPageUrl(user.id, id, page, getPaymentProvider()) });
});
