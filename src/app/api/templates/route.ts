import { z } from "zod";
import { BUSINESS_TYPES } from "@/lib/domain";
import { jsonOk, parseWith, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { listTemplates } from "@/server/templates";

const querySchema = z.object({ category: z.enum(BUSINESS_TYPES) });

/** GET /api/templates?category=beauty_salon — active templates for the wizard. */
export const GET = route(async (request: Request) => {
  await requireUser();
  const { category } = parseWith(querySchema, {
    category: new URL(request.url).searchParams.get("category"),
  });
  return jsonOk(await listTemplates(category));
});
