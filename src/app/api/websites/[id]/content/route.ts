import { jsonOk, parseJson, route } from "@/server/api";
import { saveContent, saveContentSchema } from "@/server/content";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

/** PUT { content, baseRevision } — the editor's autosave. */
export const PUT = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  // Full sites with long menus stay well under this.
  const input = await parseJson(request, saveContentSchema, 500_000);
  return jsonOk(await saveContent(user.id, id, input));
});
