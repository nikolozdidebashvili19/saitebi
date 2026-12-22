import { z } from "zod";

/** Public addresses of published websites: `{subdomain}.{root domain}`. */

/** Request header the proxy sets on tenant requests: `{subdomain}/{locale segment}`. */
export const SITE_HEADER = "x-saiti-site";

/** Names that could be mistaken for the platform itself, or that the platform may need. */
const RESERVED = new Set(
  ("www app api admin dashboard editor preview published login register auth account accounts billing pay payment payments " +
    "support help docs blog status mail email smtp imap pop ftp ns ns1 ns2 mx cdn media static assets images img files " +
    "dev test testing staging demo beta internal root system security abuse postmaster webmaster hostmaster " +
    "saiti official about contact terms privacy legal").split(" "),
);

export const subdomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "too_short")
  .max(40, "too_long")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "invalid_characters")
  .refine((s) => !RESERVED.has(s), "reserved");

const GEORGIAN: Record<string, string> = {
  ა: "a", ბ: "b", გ: "g", დ: "d", ე: "e", ვ: "v", ზ: "z", თ: "t", ი: "i", კ: "k", ლ: "l",
  მ: "m", ნ: "n", ო: "o", პ: "p", ჟ: "zh", რ: "r", ს: "s", ტ: "t", უ: "u", ფ: "p", ქ: "k",
  ღ: "gh", ყ: "q", შ: "sh", ჩ: "ch", ც: "ts", ძ: "dz", წ: "ts", ჭ: "ch", ხ: "kh", ჯ: "j", ჰ: "h",
};

/** A valid address made from the business name, e.g. "სალონი ნინო" → "saloni-nino". */
export function suggestSubdomain(businessName: string): string {
  const slug = [...businessName.toLowerCase().normalize("NFKD")]
    .map((c) => GEORGIAN[c] ?? c)
    .join("")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 34)
    .replace(/^-+|-+$/g, "");
  if (subdomainSchema.safeParse(slug).success) return slug;
  return slug ? `${slug}-site` : "my-site";
}

/**
 * The tenant part of a request's host, or null when the request is for the
 * platform's own app. Anything else under the root domain is a tenant
 * address, whether or not such a site exists.
 */
export function tenantFromHost(host: string | null, rootDomain: string, appHost: string): string | null {
  const name = host?.toLowerCase().replace(/\.(?=:|$)/, "");
  const root = rootDomain.toLowerCase();
  if (!name || name === appHost.toLowerCase() || name === `www.${root}` || !name.endsWith(`.${root}`)) return null;
  return name.slice(0, -(root.length + 1));
}

/** Internal path that serves a public path of a tenant site. */
export function tenantPath(subdomain: string, pathname: string): { path: string; locale: string } {
  const base = `/published/${encodeURIComponent(subdomain)}`;
  // Internal names without the extension: Next.js would build a `sitemap.xml` folder ahead of time.
  if (pathname === "/robots.txt") return { path: `${base}/robots`, locale: "default" };
  if (pathname === "/sitemap.xml") return { path: `${base}/sitemap`, locale: "default" };
  const locale = pathname === "/" ? "default" : pathname === "/ka" || pathname === "/en" ? pathname.slice(1) : "missing";
  return { path: `${base}/${locale}`, locale };
}
