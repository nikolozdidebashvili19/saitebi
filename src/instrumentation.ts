import type { Instrumentation } from "next";

/** Errors while rendering pages. Next.js logs them; API routes report their own (src/server/api.ts). */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { alertOperator } = await import("@/server/alerts");
  await alertOperator(`page:${context.routePath}`, `Page error: ${context.routePath}`, error);
};
