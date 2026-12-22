import { changeTemplate, templateChangeSchema } from "@/server/admin/settings";
import { jsonOk, parseJson, route } from "@/server/api";
import { requireAdmin } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

/** PATCH { isActive } — offers a design to owners, or stops offering it. */
export const PATCH = route(async (request: Request, { params }: Context) => {
  const admin = await requireAdmin();
  const { id } = await params;
  await changeTemplate(admin, id, await parseJson(request, templateChangeSchema, 1000));
  return jsonOk({ id });
});
