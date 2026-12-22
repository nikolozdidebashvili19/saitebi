import { jsonOk, parseJson, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { createWebsiteSchema } from "@/lib/validation/website";
import { listWebsiteSummaries, toWebsiteDetail } from "@/server/website-dto";
import { createWebsite } from "@/server/websites";

/** The signed-in user's websites. */
export const GET = route(async () => {
  const user = await requireUser();
  return jsonOk(await listWebsiteSummaries(user.id));
});

/** Creates a draft website owned by the signed-in user. */
export const POST = route(async (request: Request) => {
  const user = await requireUser();
  const input = await parseJson(request, createWebsiteSchema, 2_000);
  const website = await createWebsite(user.id, input);
  return jsonOk(await toWebsiteDetail(website), { status: 201 });
});
