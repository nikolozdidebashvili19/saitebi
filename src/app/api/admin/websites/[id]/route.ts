import { changeWebsite, websiteChangeSchema } from "@/server/admin/websites";
import { jsonOk, parseJson, route } from "@/server/api";
import { requireAdmin } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

/** PATCH { action: "suspend" | "restore" | "unpublish" } */
export const PATCH = route(async (request: Request, { params }: Context) => {
  const admin = await requireAdmin();
  const { id } = await params;
  await changeWebsite(admin, id, await parseJson(request, websiteChangeSchema, 1000));
  return jsonOk({ id });
});
