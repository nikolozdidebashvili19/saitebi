import { jsonOk, parseJson, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { updateWebsiteSchema } from "@/lib/validation/website";
import { toWebsiteDetail } from "@/server/website-dto";
import { getStorage } from "@/server/storage";
import { deleteOwnedWebsite, getOwnedWebsite, updateOwnedWebsite } from "@/server/websites";

type Context = { params: Promise<{ id: string }> };

export const GET = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  return jsonOk(await toWebsiteDetail(await getOwnedWebsite(user.id, id)));
});

export const PATCH = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  const input = await parseJson(request, updateWebsiteSchema, 20_000);
  return jsonOk(await toWebsiteDetail(await updateOwnedWebsite(user.id, id, input)));
});

export const DELETE = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  const { storageKeys } = await deleteOwnedWebsite(user.id, id);
  // The website is already gone; orphaned files are harmless, so a storage error is logged, not returned.
  await getStorage()
    .delete(storageKeys)
    .catch((error: unknown) => console.error(`Failed to delete files of website ${id}`, error));
  return new Response(null, { status: 204 });
});
