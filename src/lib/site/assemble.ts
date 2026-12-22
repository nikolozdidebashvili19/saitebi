import { z } from "zod";
import type { BusinessType, Feature, MediaRole, SiteLocale } from "@/lib/domain";
import type { BusinessDetails } from "@/lib/validation/details";
import type { BusinessInfoInput } from "@/lib/validation/website";
import {
  CONTENT_SCHEMA_VERSION,
  websiteContentSchema,
  type Action,
  type ImageRef,
  type LocalizedText,
  type Section,
  type SectionType,
  type Theme,
  type WebsiteContent,
} from "./content-schema";
import { buildTheme, type ThemeWishes } from "./build-theme";
import { planSite, type TemplateBlueprint } from "./templates";

/**
 * Builds a website from deterministic parts plus AI-written copy.
 *
 * Code decides structure, layout, theme, images, links and every business
 * fact. The owner's lists (services, prices, menu, team, FAQ, reviews, ...)
 * are copied verbatim. The AI only writes framing copy: headlines, about
 * text, section headings and intros, button and menu labels, SEO text.
 */

// ---------------------------------------------------------------- inputs

export interface SiteSource {
  businessName: string;
  businessType: BusinessType;
  language: SiteLocale;
  secondaryLanguage: SiteLocale | null;
  businessInfo: BusinessInfoInput;
  selectedFeatures: Feature[];
  details: BusinessDetails;
  designPreferences: ThemeWishes & {
    /** Tone wishes, passed to the copywriter only. */
    style?: string | null;
    instructions?: string | null;
  };
}

export interface SourceMedia {
  id: string;
  role: MediaRole;
  order: number;
}

/** Sections whose copy the AI writes (everything between hero and footer). */
export type CopySectionType = Exclude<SectionType, "navigation" | "hero" | "footer">;

export interface ContentPlan {
  languages: SiteLocale[];
  sections: { type: SectionType; variant: string; bookingKind?: "appointment" | "table" }[];
  theme: Theme;
  contactShow: { phone: boolean; email: boolean; address: boolean; hours: boolean; socials: boolean; form: boolean };
}

// ------------------------------------------------------------------ plan

function imagesFor(media: SourceMedia[], roles: MediaRole[]): SourceMedia[] {
  return media
    .filter((m) => roles.includes(m.role))
    .sort((a, b) => roles.indexOf(a.role) - roles.indexOf(b.role) || a.order - b.order);
}

/**
 * Decides exactly which sections the site gets. Sections with nothing real to
 * show (no services entered, no photos, no address) are left out instead of
 * being filled with invented content.
 */
export function planContent(blueprint: TemplateBlueprint, source: SiteSource, media: SourceMedia[]): ContentPlan {
  const plan = planSite(blueprint, source.selectedFeatures);
  const info = source.businessInfo;
  const d = source.details;
  const hasPhone = Boolean(info.phone);

  const contactShow = {
    phone: hasPhone,
    email: Boolean(info.email),
    address: Boolean(info.address),
    hours: (info.workingHours?.length ?? 0) > 0,
    socials: plan.contactOptions.socials && (info.socialLinks?.length ?? 0) > 0,
    form: plan.contactOptions.form,
  };

  const hasContent: Record<CopySectionType, boolean> = {
    about: Boolean(info.shortDescription || info.fullDescription),
    services: d.services.length > 0,
    products: d.products.length > 0,
    offers: d.offers.length > 0,
    gallery: imagesFor(media, ["interior", "product", "gallery", "other"]).length > 0,
    team: d.team.length > 0,
    reviews: d.reviews.length > 0,
    faq: d.faq.length > 0,
    menu: d.menu.length > 0,
    memberships: d.memberships.length > 0,
    schedule: d.schedule.length > 0,
    booking: true,
    contact: Object.values(contactShow).some(Boolean),
    map: Boolean(info.address || info.location),
  };

  const sections = plan.sections.filter(
    (s) => s.type === "navigation" || s.type === "hero" || s.type === "footer" || hasContent[s.type as CopySectionType],
  );

  return {
    languages: source.secondaryLanguage ? [source.language, source.secondaryLanguage] : [source.language],
    sections,
    theme: {
      ...buildTheme(blueprint.theme, source.designPreferences),
      floatingActions: {
        call: plan.floatingActions.call && hasPhone,
        whatsapp: plan.floatingActions.whatsapp && hasPhone,
      },
    },
    contactShow,
  };
}

export function copySectionsOf(plan: ContentPlan): CopySectionType[] {
  return plan.sections
    .map((s) => s.type)
    .filter((t): t is CopySectionType => t !== "navigation" && t !== "hero" && t !== "footer");
}

// ------------------------------------------------------------- AI copy

/** Schema of the AI's answer for one plan; every field is required, in every site language. */
export function siteCopySchema(plan: ContentPlan) {
  const text = z.object(Object.fromEntries(plan.languages.map((l) => [l, z.string()])) as Record<SiteLocale, z.ZodString>);
  const section = z.object({ navLabel: text, heading: text, intro: text });
  const sections = Object.fromEntries(
    copySectionsOf(plan).map((type) => [type, type === "about" ? section.extend({ body: text }) : section]),
  );
  return z.object({
    seo: z.object({ title: text, description: text }),
    hero: z.object({ eyebrow: text, heading: text, subheading: text, primaryCta: text, secondaryCta: text }),
    sections: z.object(sections),
    footerTagline: text,
  });
}

type CopyText = Partial<Record<SiteLocale, string>>;
export interface SiteCopy {
  seo: { title: CopyText; description: CopyText };
  hero: { eyebrow: CopyText; heading: CopyText; subheading: CopyText; primaryCta: CopyText; secondaryCta: CopyText };
  sections: Partial<Record<CopySectionType, { navLabel: CopyText; heading: CopyText; intro: CopyText; body?: CopyText }>>;
  footerTagline: CopyText;
}

// -------------------------------------------------------------- assembly

/** Text in the language the owner wrote it in. */
function owner(text: string, language: SiteLocale): LocalizedText {
  return { [language]: text } as LocalizedText;
}
function ownerOptional(text: string | undefined, language: SiteLocale): LocalizedText | undefined {
  return text ? owner(text, language) : undefined;
}
/** AI copy, with blank strings dropped; undefined when nothing is left. */
function copy(text: CopyText | undefined): LocalizedText | undefined {
  if (!text) return undefined;
  const entries = Object.entries(text).filter(([, v]) => typeof v === "string" && v.trim() !== "");
  return entries.length ? (Object.fromEntries(entries.map(([k, v]) => [k, v!.trim()])) as LocalizedText) : undefined;
}
function requiredCopy(text: CopyText | undefined, fallback: string, language: SiteLocale): LocalizedText {
  return copy(text) ?? owner(fallback, language);
}
const image = (m: SourceMedia | undefined): ImageRef | null => (m ? { mediaId: m.id } : null);
const price = (amount: number | undefined, from = false) =>
  amount === undefined ? undefined : { amount, currency: "GEL" as const, from };

/** Assembles and validates the final content. Throws a ZodError if anything is invalid. */
export function assembleSite(plan: ContentPlan, source: SiteSource, media: SourceMedia[], ai: SiteCopy): WebsiteContent {
  const lang = source.language;
  const d = source.details;
  const types = new Set(plan.sections.map((s) => s.type));
  const copyFor = (type: CopySectionType) => ai.sections[type];
  const heading = (type: CopySectionType) => requiredCopy(copyFor(type)?.heading, source.businessName, lang);
  const intro = (type: CopySectionType) => copy(copyFor(type)?.intro);

  const cover = imagesFor(media, ["cover", "interior", "gallery", "product"])[0];
  const aboutImage = imagesFor(media, ["interior", "gallery"]).find((m) => m.id !== cover?.id);
  const photosById = new Map(media.map((m) => [m.id, m]));
  const photoOf = (item: { photoMediaId?: string }) => image(item.photoMediaId ? photosById.get(item.photoMediaId) : undefined);

  const primaryTarget = (["booking", "contact"] as const).find((t) => types.has(t));
  const primaryAction: Action | null = primaryTarget
    ? { kind: "section", label: requiredCopy(ai.hero.primaryCta, source.businessName, lang), target: primaryTarget }
    : source.businessInfo.phone
      ? { kind: "phone", label: requiredCopy(ai.hero.primaryCta, source.businessInfo.phone, lang) }
      : null;
  const secondaryTarget = (["services", "menu", "memberships", "products", "gallery"] as const).find((t) => types.has(t));
  const secondaryAction: Action | null =
    secondaryTarget && copy(ai.hero.secondaryCta)
      ? { kind: "section", label: copy(ai.hero.secondaryCta)!, target: secondaryTarget }
      : null;

  const sections: Section[] = plan.sections.map((slot): Section => {
    const variant = slot.variant as never;
    switch (slot.type) {
      case "navigation":
        return {
          id: "navigation",
          type: "navigation",
          variant,
          props: {
            logo: image(imagesFor(media, ["logo"])[0]),
            links: copySectionsOf(plan)
              .filter((t) => t !== "map")
              .slice(0, 6)
              .map((t) => ({ label: requiredCopy(copyFor(t)?.navLabel, t, lang), target: t })),
            cta: primaryAction,
          },
        };
      case "hero":
        return {
          id: "hero",
          type: "hero",
          variant,
          props: {
            eyebrow: copy(ai.hero.eyebrow),
            heading: requiredCopy(ai.hero.heading, source.businessName, lang),
            subheading: copy(ai.hero.subheading),
            image: image(cover),
            primaryAction,
            secondaryAction,
          },
        };
      case "about":
        return {
          id: "about",
          type: "about",
          variant,
          props: {
            heading: heading("about"),
            body: requiredCopy(
              copyFor("about")?.body,
              source.businessInfo.fullDescription ?? source.businessInfo.shortDescription ?? source.businessName,
              lang,
            ),
            image: image(aboutImage),
            highlights: [],
          },
        };
      case "services":
        return {
          id: "services",
          type: "services",
          variant,
          props: {
            heading: heading("services"),
            intro: intro("services"),
            items: d.services.map((s) => ({
              id: s.id,
              name: owner(s.name, lang),
              description: ownerOptional(s.description, lang),
              price: price(s.price, s.priceFrom),
              durationMinutes: s.durationMinutes,
              image: photoOf(s) ?? undefined,
            })),
          },
        };
      case "products":
        return {
          id: "products",
          type: "products",
          variant,
          props: {
            heading: heading("products"),
            intro: intro("products"),
            items: d.products.map((p) => ({
              id: p.id,
              name: owner(p.name, lang),
              description: ownerOptional(p.description, lang),
              price: price(p.price),
              image: photoOf(p) ?? undefined,
            })),
          },
        };
      case "offers":
        return {
          id: "offers",
          type: "offers",
          variant,
          props: {
            heading: heading("offers"),
            items: d.offers.map((o) => ({
              id: o.id,
              title: owner(o.title, lang),
              description: ownerOptional(o.description, lang),
              price: price(o.price),
              validUntil: o.validUntil,
            })),
          },
        };
      case "gallery":
        return {
          id: "gallery",
          type: "gallery",
          variant,
          props: {
            heading: copy(copyFor("gallery")?.heading),
            images: imagesFor(media, ["interior", "product", "gallery", "other"]).map((m) => ({ mediaId: m.id })),
          },
        };
      case "team":
        return {
          id: "team",
          type: "team",
          variant,
          props: {
            heading: heading("team"),
            intro: intro("team"),
            members: d.team.map((m) => ({
              id: m.id,
              name: owner(m.name, lang),
              role: ownerOptional(m.role, lang),
              bio: ownerOptional(m.bio, lang),
              photo: photoOf(m),
            })),
          },
        };
      case "reviews":
        return {
          id: "reviews",
          type: "reviews",
          variant,
          props: {
            heading: heading("reviews"),
            items: d.reviews.map((r) => ({ id: r.id, author: r.author, text: owner(r.text, lang), rating: r.rating })),
          },
        };
      case "faq":
        return {
          id: "faq",
          type: "faq",
          variant,
          props: {
            heading: heading("faq"),
            items: d.faq.map((f) => ({ id: f.id, question: owner(f.question, lang), answer: owner(f.answer, lang) })),
          },
        };
      case "menu": {
        // Owner enters a flat list with a category per dish; keep first-seen category order.
        const categories = new Map<string, typeof d.menu>();
        for (const item of d.menu) categories.set(item.category, [...(categories.get(item.category) ?? []), item]);
        return {
          id: "menu",
          type: "menu",
          variant,
          props: {
            heading: heading("menu"),
            intro: intro("menu"),
            categories: [...categories].map(([name, items], i) => ({
              id: `menu-category-${i + 1}`,
              name: owner(name, lang),
              items: items.map((item) => ({
                id: item.id,
                name: owner(item.name, lang),
                description: ownerOptional(item.description, lang),
                price: price(item.price),
                image: photoOf(item) ?? undefined,
              })),
            })),
          },
        };
      }
      case "memberships":
        return {
          id: "memberships",
          type: "memberships",
          variant,
          props: {
            heading: heading("memberships"),
            intro: intro("memberships"),
            plans: d.memberships.map((p) => ({
              id: p.id,
              name: owner(p.name, lang),
              price: price(p.price)!,
              period: p.period,
              features: p.features.map((f) => owner(f, lang)),
              highlighted: false,
            })),
          },
        };
      case "schedule":
        return {
          id: "schedule",
          type: "schedule",
          variant,
          props: {
            heading: heading("schedule"),
            entries: d.schedule.map((e) => ({
              id: e.id,
              day: e.day,
              start: e.start,
              end: e.end,
              name: owner(e.name, lang),
              instructor: e.instructor,
            })),
          },
        };
      case "booking":
        return {
          id: "booking",
          type: "booking",
          variant,
          props: {
            heading: heading("booking"),
            intro: intro("booking"),
            kind: slot.bookingKind ?? "appointment",
            instructions: ownerOptional(d.booking.instructions, lang),
          },
        };
      case "contact":
        return {
          id: "contact",
          type: "contact",
          variant,
          props: { heading: heading("contact"), intro: intro("contact"), show: plan.contactShow },
        };
      case "map":
        return { id: "map", type: "map", variant, props: { heading: copy(copyFor("map")?.heading) } };
      case "footer":
        return { id: "footer", type: "footer", variant, props: { tagline: copy(ai.footerTagline) } };
    }
  });

  return websiteContentSchema.parse({
    schemaVersion: CONTENT_SCHEMA_VERSION,
    theme: plan.theme,
    seo: {
      title: requiredCopy(ai.seo.title, source.businessName, lang),
      description: requiredCopy(
        ai.seo.description,
        source.businessInfo.shortDescription ?? source.businessName,
        lang,
      ),
    },
    sections,
  });
}
