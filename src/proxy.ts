import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { getServerEnv } from "@/lib/env";
import { contentSecurityPolicy } from "@/lib/content-security-policy";
import { SITE_HEADER, tenantFromHost, tenantPath } from "@/lib/site-host";

const SIGNED_IN_ONLY = /^\/(dashboard|editor|admin|preview)(\/|$)/;
const SITE_FORM = /^\/api\/sites\/[a-f\d]{24}\/(messages|bookings)$/;

/** Requests that change something must come from the site itself. Browsers always say where such a request started. */
function isForeignChange(request: NextRequest): boolean {
  if (/^(GET|HEAD|OPTIONS)$/.test(request.method)) return false;
  const origin = request.headers.get("origin");
  if (!origin) return false; // Not a browser: payment webhooks, for example.
  return !URL.canParse(origin) || new URL(origin).host !== request.headers.get("host");
}

/** Lets a page through with its content policy. The framework puts the one-time code on its own scripts. */
function page(request: NextRequest, options: { rewrite?: URL; headers?: Record<string, string> } = {}): NextResponse {
  const { R2_PUBLIC_URL } = getServerEnv();
  const policy = contentSecurityPolicy({
    nonce: Buffer.from(crypto.randomUUID()).toString("base64"),
    mediaOrigin: R2_PUBLIC_URL && new URL(R2_PUBLIC_URL).origin,
    dev: process.env.NODE_ENV === "development",
  });
  const headers = new Headers(request.headers);
  headers.set("content-security-policy", policy);
  for (const [name, value] of Object.entries(options.headers ?? {})) headers.set(name, value);
  const response = options.rewrite ? NextResponse.rewrite(options.rewrite, { request: { headers } }) : NextResponse.next({ request: { headers } });
  response.headers.set("content-security-policy", policy);
  return response;
}

/**
 * Three jobs:
 * 1. Requests to `{subdomain}.{root domain}` are served the published website
 *    of that address. Nothing else of the app is reachable there, except the
 *    endpoints its forms use.
 * 2. Every page gets a content security policy, and changes requested by other
 *    websites are refused.
 * 3. On the app itself, a fast redirect for signed-out visitors based on
 *    cookie presence. This is not the security boundary: every protected page
 *    and API route verifies the session against the database (src/server/session.ts).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const env = getServerEnv();
  if (isForeignChange(request)) return new NextResponse(null, { status: 403 });

  const tenant = tenantFromHost(request.headers.get("host"), env.PLATFORM_ROOT_DOMAIN, new URL(env.BETTER_AUTH_URL).host);
  if (tenant !== null) {
    if (SITE_FORM.test(pathname)) return NextResponse.next();
    const { path, locale } = tenantPath(tenant, pathname);
    return page(request, { rewrite: new URL(path, request.url), headers: { [SITE_HEADER]: `${tenant}/${locale}` } });
  }

  // Published sites live only at their own addresses.
  if (pathname.startsWith("/published/")) return new NextResponse(null, { status: 404 });

  if (SIGNED_IN_ONLY.test(pathname) && !getSessionCookie(request)) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  return pathname.startsWith("/api/") ? NextResponse.next() : page(request);
}

export const config = {
  // Everything except build assets and (in development) locally stored uploads.
  matcher: ["/((?!_next/|favicon\\.ico$|dev-uploads/).*)"],
};
