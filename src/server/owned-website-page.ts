import "server-only";
import { notFound } from "next/navigation";
import { ApiError } from "@/server/api";
import { toWebsiteDetail, type WebsiteDetail } from "@/server/website-dto";
import { getOwnedWebsite } from "@/server/websites";

/** For pages: the user's website as sent to the browser, or a 404 page. */
export async function loadOwnedWebsiteOr404(userId: string, websiteId: string): Promise<WebsiteDetail> {
  try {
    return await toWebsiteDetail(await getOwnedWebsite(userId, websiteId));
  } catch (error) {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  }
}
