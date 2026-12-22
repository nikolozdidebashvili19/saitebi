/**
 * What a page may load and run. Scripts need the request's one-time code, so
 * injected markup cannot run any, on the app or on customers' websites.
 */
export function contentSecurityPolicy(options: { nonce: string; mediaOrigin?: string; dev: boolean }): string {
  const { nonce, mediaOrigin, dev } = options;
  return [
    "default-src 'self'",
    // React needs eval in development only.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Website colours and fonts are set in style attributes.
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${mediaOrigin ? ` ${mediaOrigin}` : ""}`,
    "font-src 'self'",
    "connect-src 'self'",
    // The map on customers' websites.
    "frame-src 'self' https://maps.google.com https://www.google.com",
    // The editor and the dashboard show websites in frames of the same address.
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
