import { loadPublishedSite } from "@/server/published-site";
import { siteUrl } from "@/server/site-url";

type Context = { params: Promise<{ subdomain: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { subdomain } = await params;
  const site = await loadPublishedSite(subdomain);
  const body = site
    ? `User-agent: *\nAllow: /\nSitemap: ${siteUrl(subdomain)}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
