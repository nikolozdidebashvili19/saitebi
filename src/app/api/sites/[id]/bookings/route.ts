import { jsonOk, parseJson, route } from "@/server/api";
import { customerBookingSchema } from "@/lib/validation/booking";
import { bookVisit, publicOpenTimes } from "@/server/bookings";
import { connectDb } from "@/server/db";
import { clientIp } from "@/server/site-messages";

type Context = { params: Promise<{ id: string }> };

/** Public: free times for one service (`?service=`) of a published website. */
export const GET = route(async (request: Request, { params }: Context) => {
  const { id } = await params;
  await connectDb();
  return jsonOk(await publicOpenTimes(id, new URL(request.url).searchParams.get("service") ?? undefined));
});

/** Public: books a visit. Protected like the contact form (see ../messages). */
export const POST = route(async (request: Request, { params }: Context) => {
  const { id } = await params;
  await connectDb();
  const input = await parseJson(request, customerBookingSchema, 10_000);
  const { staffId } = await bookVisit(id, input, clientIp(request.headers));
  return jsonOk({ received: true, staffId }, { status: 201 });
});
