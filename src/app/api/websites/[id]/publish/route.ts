import { jsonOk, parseJson, route } from "@/server/api";
import { publishSchema, publishWebsite, unpublishWebsite } from "@/server/publishing";
import { requireUser } from "@/server/session";
import { toWebsiteDetail } from "@/server/website-dto";
import { getOwnedWebsite } from "@/server/websites";

type Context = { params: Promise<{ id: string }> };

/** POST { subdomain } — puts the current version online, or updates the live site. */
export const POST = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  await publishWebsite(user, id, await parseJson(request, publishSchema, 1_000));
  return jsonOk(await toWebsiteDetail(await getOwnedWebsite(user.id, id)));
});

/** DELETE — takes the site offline. */
export const DELETE = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  await unpublishWebsite(user.id, id);
  return jsonOk(await toWebsiteDetail(await getOwnedWebsite(user.id, id)));
});
