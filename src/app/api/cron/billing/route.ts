import { timingSafeEqual } from "node:crypto";
import { requireEnv } from "@/lib/env";
import { ApiError, jsonOk, route } from "@/server/api";
import { getPaymentProvider } from "@/server/billing/dodo";
import { runBillingTasks } from "@/server/billing/tasks";
import { connectDb } from "@/server/db";

export const maxDuration = 300;

/** GET — daily billing upkeep. Vercel's scheduler calls it with `Authorization: Bearer CRON_SECRET` (vercel.json). */
export const GET = route(async (request: Request) => {
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${requireEnv("CRON_SECRET")}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) throw new ApiError("unauthorized");
  await connectDb();
  return jsonOk(await runBillingTasks(getPaymentProvider()));
});
