import { after } from "next/server";
import { jsonOk, route } from "@/server/api";
import { getCopywriter } from "@/server/generation/copywriter";
import { runGeneration, startGeneration } from "@/server/generation/generate";
import { requireUser } from "@/server/session";

type Context = { params: Promise<{ id: string }> };

// Generation keeps running after the response; give the function time to finish.
export const maxDuration = 300;

/**
 * Starts AI generation. Checks, the lock and the usage reservation happen
 * before responding; the work runs afterwards and records its progress on
 * the website, which the page polls.
 */
export const POST = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  const copywriter = getCopywriter();
  const { usageId } = await startGeneration(user, id, copywriter !== null);
  after(() => runGeneration(id, usageId, copywriter!));
  return jsonOk({ status: "generating" }, { status: 202 });
});
