import type { Metadata } from "next";
import type { BusinessType } from "@/lib/domain";
import { isAllDay } from "@/lib/working-hours";
import { phoneDigits, text, type RenderContext } from "./render-context";

const SCHEMA_TYPE: Record<BusinessType, string> = {
  beauty_salon: "BeautySalon",
  barbershop: "HairSalon",
  gym: "ExerciseGym",
  restaurant: "Restaurant",
  cafe: "CafeOrCoffeeShop",
  hotel: "Hotel",
  dental_clinic: "Dentist",
  car_service: "AutoRepair",
  photography: "LocalBusiness",
  other: "LocalBusiness",
};

const SCHEMA_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Page metadata for a generated site. `url` is its public address (absent in previews). */
export function siteMetadata(ctx: RenderContext, options: { url?: string; noIndex?: boolean; languages?: { locale: string; url: string }[] } = {}): Metadata {
  const title = text(ctx, ctx.content.seo.title);
  const description = text(ctx, ctx.content.seo.description);
  const cover = ctx.content.sections.find((s) => s.type === "hero");
  const image = cover?.type === "hero" && cover.props.image ? ctx.media[cover.props.image.mediaId] : undefined;
  const nav = ctx.content.sections.find((s) => s.type === "navigation");
  const logo = nav?.type === "navigation" && nav.props.logo ? ctx.media[nav.props.logo.mediaId] : undefined;
  const ogImage = image?.sources.at(-1)?.url;

  return {
    title,
    description,
    ...(options.url && { alternates: {
        canonical: options.url,
        ...(options.languages && { languages: Object.fromEntries(options.languages.map((l) => [l.locale, l.url])) }),
      },
    }),
    // The business's own logo in the browser tab instead of the platform's icon.
    ...(logo?.sources[0] && { icons: { icon: logo.sources[0].url } }),
    openGraph: {
      title,
      description,
      type: "website",
      locale: ctx.locale === "ka" ? "ka_GE" : "en_US",
      siteName: ctx.businessName,
      ...(options.url && { url: options.url }),
      ...(ogImage && { images: [{ url: ogImage }] }),
    },
    robots: options.noIndex ? { index: false, follow: false } : undefined,
  };
}

/** schema.org LocalBusiness data, built only from facts the owner entered. */
export function localBusinessJsonLd(ctx: RenderContext, url?: string): Record<string, unknown> {
  const info = ctx.info;
  const hours = (info.workingHours ?? []).filter((h) => !h.closed && h.open && h.close);
  return {
    "@context": "https://schema.org",
    "@type": SCHEMA_TYPE[ctx.businessType],
    name: ctx.businessName,
    description: text(ctx, ctx.content.seo.description) || undefined,
    ...(url && { url }),
    ...(info.phone && { telephone: `+${phoneDigits(info.phone)}` }),
    ...(info.email && { email: info.email }),
    ...(info.address && { address: { "@type": "PostalAddress", streetAddress: info.address, addressCountry: "GE" } }),
    ...(info.location && { geo: { "@type": "GeoCoordinates", latitude: info.location.lat, longitude: info.location.lng } }),
    ...(hours.length > 0 && {
      openingHoursSpecification: hours.map((h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: SCHEMA_DAYS[h.day],
        opens: h.open,
        // Search engines read 00:00–23:59 as open around the clock.
        closes: isAllDay(h) ? "23:59" : h.close,
      })),
    }),
    ...((info.socialLinks?.length ?? 0) > 0 && { sameAs: info.socialLinks!.map((l) => l.url) }),
  };
}

/** Serializes JSON-LD for a <script> tag without letting content close the tag. */
export function jsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
