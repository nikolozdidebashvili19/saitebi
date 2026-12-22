import "server-only";
import { cache } from "react";
import type { Types } from "mongoose";
import type { SiteLocale } from "@/lib/domain";
import type { WebsiteContent } from "@/lib/site/content-schema";
import { subdomainSchema } from "@/lib/site-host";
import { PublishedSite } from "@/models/published-site";
import { Website } from "@/models/website";
import { connectDb } from "@/server/db";
import { publishedImages } from "@/server/media";
import { loadRenderContext, siteLanguages } from "@/server/site-render";
import { siteUrl } from "@/server/site-url";
import { hasActiveSubscription } from "@/server/subscription-access";
import type { RenderContext } from "@/site/render-context";

/** Whether visitors may see a website now: published, not suspended, and paid for (or in its trial). */
export async function isOnline(site: { _id: Types.ObjectId; deployment?: { status: string } | null }): Promise<boolean> {
  if (site.deployment?.status === "suspended") return false;
  const [published, paid] = await Promise.all([
    PublishedSite.exists({ websiteId: site._id }),
    hasActiveSubscription(site._id),
  ]);
  return published !== null && paid;
}

/**
 * The public copy behind an address, or null when nothing may be shown there.
 * Checked on every visit, so unpublishing, suspension and an expired
 * subscription apply at once.
 */
export async function findPublishedSite(subdomain: string) {
  if (!subdomainSchema.safeParse(subdomain).success) return null;
  const site = await Website.findOne({ subdomain }, { deployment: 1 }).lean();
  if (!site || site.deployment?.status === "suspended") return null;
  const [published, paid] = await Promise.all([PublishedSite.findOne({ websiteId: site._id }).lean(), hasActiveSubscription(site._id)]);
  // Rendering uses the website's own id (forms post to it).
  return published && paid ? { ...published, _id: published.websiteId } : null;
}

/** Cached per request: layout, metadata and page share one lookup. */
export const loadPublishedSite = cache(async (subdomain: string) => {
  await connectDb();
  return findPublishedSite(subdomain);
});

/** The languages visitors can choose: a second one only once the site has text in it. */
export function publishedLanguages(site: NonNullable<Awaited<ReturnType<typeof findPublishedSite>>>): SiteLocale[] {
  const { title } = (site.content as WebsiteContent).seo;
  return siteLanguages(site).filter((locale, i) => i === 0 || title[locale]);
}

/** Public address of each language: the main one at `/`, the other at `/{lang}`. */
export function languageUrls(subdomain: string, languages: SiteLocale[]): { locale: SiteLocale; url: string }[] {
  const base = siteUrl(subdomain);
  return languages.map((locale, i) => ({ locale, url: i === 0 ? `${base}/` : `${base}/${locale}` }));
}

/** Render data for one language of a published site; null when there is no such page. */
export const loadPublishedPage = cache(
  async (subdomain: string, segment: string): Promise<{ ctx: RenderContext; url: string } | null> => {
    const site = await loadPublishedSite(subdomain);
    if (!site) return null;
    const languages = publishedLanguages(site);
    const locale = segment === "default" ? languages[0] : languages.find((l) => l === segment);
    if (!locale) return null;
    const ctx = await loadRenderContext(site, { locale, mode: "published", media: publishedImages(site.media) });
    if (!ctx) return null;
    const urls = languageUrls(subdomain, languages);
    return {
      ctx: { ...ctx, languages: urls.map((u) => ({ locale: u.locale, href: new URL(u.url).pathname })) },
      url: urls.find((u) => u.locale === locale)!.url,
    };
  },
);
