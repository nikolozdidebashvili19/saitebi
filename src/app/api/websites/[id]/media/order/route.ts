import { jsonOk, parseJson, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { reorderMediaSchema } from "@/lib/validation/media";
import { reorderMedia } from "@/server/media";

type Context = { params: Promise<{ id: string }> };

/** PUT { role, ids } — new order of one role's images. */
export const PUT = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  const { role, ids } = await parseJson(request, reorderMediaSchema, 10_000);
  return jsonOk(await reorderMedia(user.id, id, role, ids));
});
