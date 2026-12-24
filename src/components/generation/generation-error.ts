import type { Messages } from "@/i18n/types";

/** Maps a server reason or job error code to a translated message. */
export function generationErrorMessage(code: string | null | undefined, t: Messages["generation"]): string {
  switch (code) {
    case "ai_limit":
    case "ai_busy":
    case "ai_rate_limit":
    case "ai_daily_limit":
    case "ai_free_limit":
    case "ai_paused":
    case "subscription_required":
    case "setup_incomplete":
    case "info_missing":
    case "email_not_verified":
    case "invalid_template":
    case "refused":
      return t.errors[code];
    case "ai_unavailable":
      return t.errors.ai_paused;
    default:
      return t.errors.generic;
  }
}

/** Extracts the reason from an API error body for a failed generation start. */
export function startErrorCode(details: unknown): string | undefined {
  if (!details || typeof details !== "object") return undefined;
  const d = details as { reason?: string; templateId?: string[] };
  if (d.templateId?.[0] === "invalid_template" || d.templateId?.[0] === "required") return "invalid_template";
  return d.reason;
}
