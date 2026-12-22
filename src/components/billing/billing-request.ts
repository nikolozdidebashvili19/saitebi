import type { Messages } from "@/i18n/types";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";

/** Calls a billing route. Returns the data, or the message to show the owner. */
export async function billingRequest<T>(url: string, method: "POST" | "PATCH", body: unknown, t: Messages): Promise<{ data: T } | { error: string }> {
  const result = await apiRequest<T>(url, { method, body: JSON.stringify(body) });
  if (result.ok) return { data: result.data };
  const reason = (result.details as { reason?: string } | undefined)?.reason;
  const errors: Record<string, string> = t.billing.errors;
  return { error: reason && Object.hasOwn(errors, reason) ? errors[reason] : apiErrorMessage(result.code, t.apiErrors) };
}
