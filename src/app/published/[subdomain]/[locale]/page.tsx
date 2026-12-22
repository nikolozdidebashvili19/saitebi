import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { languageUrls, loadPublishedPage, loadPublishedSite } from "@/server/published-site";
import { siteMetadata } from "@/site/seo";
import { Site } from "@/site/site";

/** A published website. Reached only through its own address (src/proxy.ts). */
type Props = PageProps<"/published/[subdomain]/[locale]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subdomain, locale } = await params;
  const page = await loadPublishedPage(subdomain, locale);
  if (!page) return { robots: { index: false, follow: false } };
  const languages = (page.ctx.languages ?? []).map((l) => l.locale);
  return siteMetadata(page.ctx, {
    url: page.url,
    languages: languages.length > 1 ? languageUrls(subdomain, languages) : undefined,
  });
}

export default async function PublishedPage({ params }: Props) {
  const { subdomain, locale } = await params;
  const page = await loadPublishedPage(subdomain, locale);
  if (!page) {
    // The site is online but has no such page: published sites are a single page.
    if (await loadPublishedSite(subdomain)) redirect("/");
    notFound();
  }
  // The main language has one address, `/`.
  if (locale === page.ctx.primary) permanentRedirect("/");
  return <Site ctx={page.ctx} url={page.url} />;
}
