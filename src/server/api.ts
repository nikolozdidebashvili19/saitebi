import { NextResponse } from "next/server";
import { z } from "zod";
import { alertOperator } from "@/server/alerts";

/**
 * Stable machine-readable error codes. The client maps them to translated
 * messages, so API responses never carry user-facing text.
 */
export type ApiErrorCode =
  | "bad_request"
  | "validation_failed"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "payload_too_large"
  | "rate_limited"
  | "internal_error";

const STATUS: Record<ApiErrorCode, number> = {
  bad_request: 400,
  validation_failed: 422,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  payload_too_large: 413,
  rate_limited: 429,
  internal_error: 500,
};

export class ApiError extends Error {
  readonly status: number;

  constructor(
    readonly code: ApiErrorCode,
    readonly details?: unknown,
  ) {
    super(code);
    this.name = "ApiError";
    this.status = STATUS[code];
  }
}

export interface ApiErrorBody {
  error: { code: ApiErrorCode; details?: unknown };
}

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ data }, init);
}

export function jsonError(error: ApiError) {
  const body: ApiErrorBody = {
    error: { code: error.code, ...(error.details !== undefined && { details: error.details }) },
  };
  return NextResponse.json(body, { status: error.status });
}

/** Default cap for JSON request bodies. Routes may pass a smaller limit. */
export const DEFAULT_MAX_BODY_BYTES = 100_000;

/** Reads a JSON body with a size cap and validates it against `schema`. */
export async function parseJson<S extends z.ZodType>(
  request: Request,
  schema: S,
  maxBytes = DEFAULT_MAX_BODY_BYTES,
): Promise<z.infer<S>> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) throw new ApiError("payload_too_large");

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    throw new ApiError("payload_too_large");
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ApiError("bad_request");
  }
  return parseWith(schema, raw);
}

/**
 * Field errors keyed by dotted path (`businessInfo.phone`, `details.services.0.name`),
 * so forms can show each message next to its field.
 */
export type FieldErrors = Record<string, string[]>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (errors[key] ??= []).push(issue.message);
  }
  return errors;
}

/** Validates any value (query params, route params) against `schema`. */
export function parseWith<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new ApiError("validation_failed", fieldErrors(result.error));
  }
  return result.data;
}

/**
 * Wraps a route handler so known errors become typed JSON responses and
 * unknown errors are logged and returned as a generic 500 without internals.
 */
export function route<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof ApiError) return jsonError(error);
      const [request] = args;
      const endpoint = request instanceof Request ? `${request.method} ${new URL(request.url).pathname.replace(/[a-f\d]{24}/g, "[id]")}` : "API";
      console.error(`Unhandled error in ${endpoint}`, error);
      await alertOperator(`api:${endpoint}`, `Error in ${endpoint}`, error);
      return jsonError(new ApiError("internal_error"));
    }
  };
}
