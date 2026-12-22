import type { Messages } from "@/i18n/types";
import type { ApiErrorBody, ApiErrorCode } from "@/server/api";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: ApiErrorCode; details?: unknown };

/** Calls one of the app's JSON API routes and normalises success and failure. */
export async function apiRequest<T>(url: string, init?: RequestInit): Promise<ApiResult<T>> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { "content-type": "application/json", ...init?.headers },
    });
  } catch {
    return { ok: false, code: "internal_error" };
  }

  if (response.status === 204) return { ok: true, data: undefined as T };

  const body: unknown = await response.json().catch(() => null);
  if (response.ok && body && typeof body === "object" && "data" in body) {
    return { ok: true, data: body.data as T };
  }
  const error = (body as ApiErrorBody | null)?.error;
  return { ok: false, code: error?.code ?? "internal_error", details: error?.details };
}

export function apiErrorMessage(code: ApiErrorCode, t: Messages["apiErrors"]): string {
  switch (code) {
    case "validation_failed":
    case "bad_request":
      return t.validation;
    case "not_found":
      return t.notFound;
    case "unauthorized":
      return t.unauthorized;
    case "rate_limited":
      return t.rateLimited;
    default:
      return t.generic;
  }
}
