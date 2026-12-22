import { ApiError, jsonOk, parseJson, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { restoreVersion, restoreVersionSchema } from "@/server/versions";

type Context = { params: Promise<{ id: string; version: string }> };

/** POST { baseRevision } — makes an earlier version current; returns the restored content. */
export const POST = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id, version } = await params;
  const versionNumber = Number(version);
  if (!Number.isInteger(versionNumber) || versionNumber < 1) throw new ApiError("not_found");
  const input = await parseJson(request, restoreVersionSchema, 1_000);
  return jsonOk(await restoreVersion(user.id, id, versionNumber, input));
});
