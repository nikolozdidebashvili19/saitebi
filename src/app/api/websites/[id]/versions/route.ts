import { jsonOk, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { listVersions } from "@/server/versions";

type Context = { params: Promise<{ id: string }> };

/** GET — the website's restore points, newest first. */
export const GET = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  return jsonOk(await listVersions(user.id, id));
});
