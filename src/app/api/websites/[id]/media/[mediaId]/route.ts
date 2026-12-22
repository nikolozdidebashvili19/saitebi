import { jsonOk, parseJson, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { updateMediaSchema } from "@/lib/validation/media";
import { deleteMedia, updateMedia } from "@/server/media";

type Context = { params: Promise<{ id: string; mediaId: string }> };

export const PATCH = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id, mediaId } = await params;
  // Validated again inside updateMedia, which also needs to know which keys were sent.
  const input = await parseJson(request, updateMediaSchema.passthrough(), 2_000);
  return jsonOk(await updateMedia(user.id, id, mediaId, input));
});

export const DELETE = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id, mediaId } = await params;
  await deleteMedia(user.id, id, mediaId);
  return new Response(null, { status: 204 });
});
