import { route } from "@/server/api";
import { cancelBooking } from "@/server/bookings";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string; bookingId: string }> };

/** Cancels a booking and frees its time. The record is kept. */
export const DELETE = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id, bookingId } = await params;
  await cancelBooking(user.id, id, bookingId);
  return new Response(null, { status: 204 });
});
