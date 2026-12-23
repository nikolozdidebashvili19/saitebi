import { changeUser, userChangeSchema } from "@/server/admin/users";
import { jsonOk, parseJson, route } from "@/server/api";
import { requireAdmin } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

/** PATCH { status }, { role } or { email } — suspends or restores an account, gives or takes admin rights, changes its email. */
export const PATCH = route(async (request: Request, { params }: Context) => {
  const admin = await requireAdmin();
  const { id } = await params;
  await changeUser(admin, id, await parseJson(request, userChangeSchema, 1000));
  return jsonOk({ id });
});
