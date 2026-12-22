import { revalidateTag } from "next/cache";
import { adminSettingsSchema } from "@/lib/admin-settings";
import { changeSettings } from "@/server/admin/settings";
import { jsonOk, parseJson, route } from "@/server/api";
import { PUBLIC_PRICING_TAG } from "@/server/public-pricing";
import { requireAdmin } from "@/server/session";

/** PATCH with only the settings to change. */
export const PATCH = route(async (request: Request) => {
  const admin = await requireAdmin();
  await changeSettings(admin, await parseJson(request, adminSettingsSchema, 10_000));
  // The landing page shows the price and the number of edits.
  revalidateTag(PUBLIC_PRICING_TAG, { expire: 0 });
  return jsonOk({ saved: true });
});
