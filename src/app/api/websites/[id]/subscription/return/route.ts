import { Types } from "mongoose";
import { notFound, redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { confirmCheckout } from "@/server/billing/billing";
import { getPaymentProvider } from "@/server/billing/dodo";
import { requireUserPage } from "@/server/session";

/**
 * GET — where the payment page sends the owner back. The status in the address
 * is ignored: the provider is asked directly, so the website is ready to
 * publish at once. If that fails, the webhook brings the same news.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();
  const page = `/dashboard/sites/${id}`;
  const user = await requireUserPage(page);
  try {
    await confirmCheckout(user.id, id, request.nextUrl.searchParams.get("subscription_id"), getPaymentProvider());
  } catch (error) {
    console.error(`Could not confirm the payment for website ${id} on return`, error);
  }
  redirect(`${page}?billing=done`);
}
