import { z } from "zod";
import { parseJson, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { setMessageRead } from "@/server/site-messages";

type Context = { params: Promise<{ id: string; messageId: string }> };

const changeSchema = z.strictObject({ read: z.boolean() });

/** Marks a customer's message as read or as new again. */
export const PATCH = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id, messageId } = await params;
  const { read } = await parseJson(request, changeSchema, 1_000);
  await setMessageRead(user.id, id, messageId, read);
  return new Response(null, { status: 204 });
});
