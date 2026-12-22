import { z } from "zod";
import { jsonOk, parseJson, route } from "@/server/api";
import { setCancellation, startCheckout } from "@/server/billing/billing";
import { getPaymentProvider } from "@/server/billing/dodo";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

/** Billing never starts without the owner's explicit agreement to monthly payments. */
const checkoutSchema = z.object({ agreed: z.literal(true) });
const updateSchema = z.object({ cancelAtPeriodEnd: z.boolean() });

/** POST { agreed: true } — returns the address of the payment page. */
export const POST = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  await parseJson(request, checkoutSchema, 1_000);
  return jsonOk({ url: await startCheckout(user, id, getPaymentProvider()) });
});

/** PATCH { cancelAtPeriodEnd } — cancels the subscription, or keeps it after all. */
export const PATCH = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  const { cancelAtPeriodEnd } = await parseJson(request, updateSchema, 1_000);
  await setCancellation(user.id, id, cancelAtPeriodEnd, getPaymentProvider());
  return jsonOk({ cancelAtPeriodEnd });
});
