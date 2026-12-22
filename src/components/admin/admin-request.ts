import type { Messages } from "@/i18n/types";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";

/** Sends an admin's change. Returns the message to show when it was refused, or null. */
export async function sendAdminChange(url: string, body: object, t: Messages): Promise<string | null> {
  const result = await apiRequest(url, { method: "PATCH", body: JSON.stringify(body) });
  if (result.ok) return null;
  const known: Record<string, string> = t.admin.errors;
  const reason = (result.details as { reason?: string } | undefined)?.reason;
  return known[reason ?? ""] ?? known[result.code] ?? apiErrorMessage(result.code, t.apiErrors);
}
