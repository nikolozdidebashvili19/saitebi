import "server-only";
import type { Types } from "mongoose";
import { messagesFor } from "@/i18n/dictionaries";
import { SITE_LOCALES, type BusinessType, type SiteLocale } from "@/lib/domain";
import { websiteContentSchema } from "@/lib/site/content-schema";
import type { BusinessInfoInput } from "@/lib/validation/website";
import { mediaForSite } from "@/server/media";
import type { RenderContext } from "@/site/render-context";

interface RenderableWebsite {
  _id: Types.ObjectId;
  businessName: string;
  businessType: BusinessType;
  language: SiteLocale;
  secondaryLanguage?: SiteLocale | null;
  businessInfo?: unknown;
  content?: unknown;
}

/** Languages a site can be shown in, main language first. */
export function siteLanguages(site: RenderableWebsite): SiteLocale[] {
  return site.secondaryLanguage && site.secondaryLanguage !== site.language
    ? [site.language, site.secondaryLanguage]
    : [site.language];
}

/**
 * Everything needed to render a site. Stored content is re-validated; a site
 * whose content fails validation is not rendered (returns null) and is logged.
 */
export async function loadRenderContext(
  site: RenderableWebsite,
  options: { locale?: string | null; mode: RenderContext["mode"]; media?: RenderContext["media"] },
): Promise<RenderContext | null> {
  const parsed = websiteContentSchema.safeParse(site.content);
  if (!parsed.success) {
    if (site.content) console.error(`Website ${String(site._id)} has invalid content`, parsed.error.issues.slice(0, 5));
    return null;
  }
  const languages = siteLanguages(site);
  const locale = languages.find((l) => l === options.locale) ?? site.language;

  return {
    websiteId: String(site._id),
    businessName: site.businessName,
    businessType: site.businessType,
    content: parsed.data,
    info: (site.businessInfo ?? {}) as BusinessInfoInput,
    media: options.media ?? (await mediaForSite(site._id)),
    locale,
    primary: site.language,
    mode: options.mode,
    t: messagesFor(SITE_LOCALES.includes(locale) ? locale : "ka"),
  };
}
