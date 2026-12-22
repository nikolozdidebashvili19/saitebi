import { languageUrls, loadPublishedSite, publishedLanguages } from "@/server/published-site";

type Context = { params: Promise<{ subdomain: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { subdomain } = await params;
  const site = await loadPublishedSite(subdomain);
  if (!site) return new Response(null, { status: 404 });
  // Addresses contain only [a-z0-9-], so nothing needs XML escaping.
  const urls = languageUrls(subdomain, publishedLanguages(site))
    .map(({ url }) => `<url><loc>${url}</loc><lastmod>${site.publishedAt.toISOString()}</lastmod></url>`)
    .join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { "content-type": "application/xml; charset=utf-8" } },
  );
}
