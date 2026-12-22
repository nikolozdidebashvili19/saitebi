import { proposeAiEdit, getProposalWriter, aiEditRequestSchema } from "@/server/ai-edit";
import { getEditAllowance } from "@/server/ai-usage";
import { jsonOk, parseJson, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { getOwnedWebsite } from "@/server/websites";

type Context = { params: Promise<{ id: string }> };

export const maxDuration = 300;

/** GET — this month's AI edits used and allowed. */
export const GET = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  await getOwnedWebsite(user.id, id);
  return jsonOk(await getEditAllowance(id));
});

/** POST { instruction, selection, baseRevision } — returns a proposal to preview; saves nothing. */
export const POST = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  const input = await parseJson(request, aiEditRequestSchema, 20_000);
  const proposal = await proposeAiEdit(user, id, input, getProposalWriter());
  return jsonOk({ ...proposal, allowance: await getEditAllowance(id) });
});
