import { jsonOk, parseJson, route } from "@/server/api";
import { ownerBookingSchema } from "@/lib/validation/booking";
import { addOwnerBooking, ownerOpenTimes } from "@/server/bookings";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

/** Free times the owner can still fill, for one service (`?service=`). */
export const GET = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  return jsonOk(await ownerOpenTimes(user.id, id, new URL(request.url).searchParams.get("service") ?? undefined));
});

export const POST = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  await addOwnerBooking(user.id, id, await parseJson(request, ownerBookingSchema, 10_000));
  return jsonOk({ added: true }, { status: 201 });
});
