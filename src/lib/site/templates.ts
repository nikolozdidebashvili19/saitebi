import { z } from "zod";
import type { BusinessType, Feature } from "@/lib/domain";
import { FEATURE_EFFECTS, sectionsFor } from "./catalog";
import {
  CONTENT_SCHEMA_VERSION,
  SECTION_TYPES,
  SECTION_VARIANTS,
  themeSchema,
  type SectionType,
  type Theme,
} from "./content-schema";

/**
 * A template is a design blueprint, not a demo site: theme, the layout variant
 * of each section type, and section order. It contains no copy, so no demo
 * text can ever reach a published site. Generation (ticket 09) fills content
 * from the owner's real information.
 */

export const STYLE_KEYS = ["elegant", "modern", "luxury", "clean", "bold", "warm"] as const;
export type StyleKey = (typeof STYLE_KEYS)[number];

const V = SECTION_VARIANTS;

export const templateBlueprintSchema = z.object({
  schemaVersion: z.literal(CONTENT_SCHEMA_VERSION),
  style: z.enum(STYLE_KEYS),
  theme: themeSchema.omit({ floatingActions: true }),
  /** Layout variant used for each section type. */
  variants: z.object({
    navigation: z.enum(V.navigation),
    hero: z.enum(V.hero),
    about: z.enum(V.about),
    services: z.enum(V.services),
    products: z.enum(V.products),
    offers: z.enum(V.offers),
    gallery: z.enum(V.gallery),
    team: z.enum(V.team),
    reviews: z.enum(V.reviews),
    faq: z.enum(V.faq),
    menu: z.enum(V.menu),
    memberships: z.enum(V.memberships),
    schedule: z.enum(V.schedule),
    booking: z.enum(V.booking),
    contact: z.enum(V.contact),
    map: z.enum(V.map),
    footer: z.enum(V.footer),
  }),
  /** Order of content sections between hero and footer. */
  sectionOrder: z.array(z.enum(SECTION_TYPES as [SectionType, ...SectionType[]])),
});
export type TemplateBlueprint = z.infer<typeof templateBlueprintSchema>;
type BlueprintTheme = TemplateBlueprint["theme"];
type Variants = TemplateBlueprint["variants"];

// ------------------------------------------------------------- style presets

interface StylePreset {
  theme: BlueprintTheme;
  variants: Variants;
}

export const STYLE_PRESETS: Record<StyleKey, StylePreset> = {
  elegant: {
    theme: {
      mode: "light",
      colors: { background: "#FAF7F2", surface: "#FFFFFF", text: "#1C1A17", mutedText: "#625B52", primary: "#1C1A17", primaryText: "#FAF7F2", border: "#E7E0D6" },
      fonts: { heading: "classic_serif", body: "sans" },
      radius: "none",
      spacing: "spacious",
    },
    variants: {
      navigation: "centered", hero: "full_image", about: "image_left", services: "list", products: "grid",
      offers: "banner", gallery: "masonry", team: "cards", reviews: "quotes", faq: "two_column", menu: "list",
      memberships: "table", schedule: "table", booking: "split", contact: "split", map: "boxed", footer: "columns",
    },
  },
  modern: {
    theme: {
      mode: "light",
      colors: { background: "#FFFFFF", surface: "#F4F5F7", text: "#111318", mutedText: "#555B69", primary: "#3B3BD6", primaryText: "#FFFFFF", border: "#E3E5EA" },
      fonts: { heading: "modern_sans", body: "sans" },
      radius: "md",
      spacing: "comfortable",
    },
    variants: {
      navigation: "simple", hero: "split", about: "image_right", services: "cards", products: "cards",
      offers: "cards", gallery: "grid", team: "cards", reviews: "cards", faq: "accordion", menu: "cards",
      memberships: "cards", schedule: "by_day", booking: "form", contact: "split", map: "full_width", footer: "simple",
    },
  },
  luxury: {
    theme: {
      mode: "dark",
      colors: { background: "#0E0D0C", surface: "#1A1816", text: "#F3EEE6", mutedText: "#A39B8F", primary: "#C9A961", primaryText: "#0E0D0C", border: "#2E2A25" },
      fonts: { heading: "soft_serif", body: "serif" },
      radius: "none",
      spacing: "spacious",
    },
    variants: {
      navigation: "split", hero: "centered", about: "image_right", services: "list", products: "grid",
      offers: "banner", gallery: "carousel", team: "list", reviews: "quotes", faq: "two_column", menu: "list",
      memberships: "table", schedule: "table", booking: "split", contact: "centered", map: "boxed", footer: "columns",
    },
  },
  clean: {
    theme: {
      mode: "light",
      colors: { background: "#FFFFFF", surface: "#F6F8FA", text: "#0F1A24", mutedText: "#4D5B69", primary: "#0F766E", primaryText: "#FFFFFF", border: "#E2E8EE" },
      fonts: { heading: "friendly_sans", body: "friendly_sans" },
      radius: "sm",
      spacing: "compact",
    },
    variants: {
      navigation: "simple", hero: "minimal", about: "text", services: "grid", products: "grid",
      offers: "cards", gallery: "grid", team: "cards", reviews: "cards", faq: "accordion", menu: "list",
      memberships: "cards", schedule: "table", booking: "form", contact: "split", map: "full_width", footer: "simple",
    },
  },
  bold: {
    theme: {
      mode: "dark",
      colors: { background: "#111111", surface: "#1C1C1C", text: "#FFFFFF", mutedText: "#A3A3A3", primary: "#D41F2C", primaryText: "#FFFFFF", border: "#2A2A2A" },
      fonts: { heading: "condensed_sans", body: "sans" },
      radius: "none",
      spacing: "comfortable",
    },
    variants: {
      navigation: "split", hero: "full_image", about: "image_left", services: "cards", products: "cards",
      offers: "banner", gallery: "grid", team: "cards", reviews: "cards", faq: "accordion", menu: "cards",
      memberships: "cards", schedule: "by_day", booking: "form", contact: "split", map: "full_width", footer: "simple",
    },
  },
  warm: {
    theme: {
      mode: "light",
      colors: { background: "#FBF6EE", surface: "#FFFFFF", text: "#2B211A", mutedText: "#6A5B4E", primary: "#A84B24", primaryText: "#FFFFFF", border: "#EADFD0" },
      fonts: { heading: "soft_serif", body: "friendly_sans" },
      radius: "lg",
      spacing: "comfortable",
    },
    variants: {
      navigation: "centered", hero: "split", about: "image_left", services: "cards", products: "cards",
      offers: "cards", gallery: "masonry", team: "cards", reviews: "cards", faq: "accordion", menu: "list",
      memberships: "cards", schedule: "table", booking: "split", contact: "centered", map: "boxed", footer: "columns",
    },
  },
};

// ---------------------------------------------------------- section ordering

const DEFAULT_ORDER: SectionType[] = [
  "about", "services", "memberships", "schedule", "menu", "products", "offers", "team",
  "gallery", "reviews", "faq", "booking", "contact", "map",
];

const CATEGORY_ORDER: Partial<Record<BusinessType, SectionType[]>> = {
  restaurant: ["about", "menu", "offers", "gallery", "products", "reviews", "booking", "team", "faq", "contact", "map", "services", "memberships", "schedule"],
  cafe: ["about", "menu", "products", "offers", "gallery", "reviews", "booking", "team", "faq", "contact", "map", "services", "memberships", "schedule"],
  photography: ["gallery", "about", "services", "products", "offers", "reviews", "faq", "booking", "contact", "map", "team", "menu", "memberships", "schedule"],
  gym: ["about", "memberships", "services", "schedule", "team", "gallery", "offers", "reviews", "faq", "booking", "contact", "map", "menu", "products"],
  hotel: ["about", "gallery", "services", "offers", "reviews", "booking", "faq", "team", "contact", "map", "menu", "products", "memberships", "schedule"],
};

// ----------------------------------------------------------------- templates

interface TemplateDefinition {
  category: BusinessType;
  style: StyleKey;
  /** Category-specific accent; text color on it must stay readable (tested). */
  primary?: { primary: string; primaryText: string };
}

const DEFINITIONS: TemplateDefinition[] = [
  { category: "beauty_salon", style: "elegant" },
  { category: "beauty_salon", style: "modern", primary: { primary: "#A8326E", primaryText: "#FFFFFF" } },
  { category: "beauty_salon", style: "luxury" },
  { category: "beauty_salon", style: "clean", primary: { primary: "#6D3FD1", primaryText: "#FFFFFF" } },
  { category: "barbershop", style: "bold", primary: { primary: "#B8862E", primaryText: "#111111" } },
  { category: "barbershop", style: "luxury" },
  { category: "barbershop", style: "modern", primary: { primary: "#1F2937", primaryText: "#FFFFFF" } },
  { category: "gym", style: "bold" },
  { category: "gym", style: "modern", primary: { primary: "#2152D9", primaryText: "#FFFFFF" } },
  { category: "gym", style: "clean", primary: { primary: "#157A3B", primaryText: "#FFFFFF" } },
  { category: "restaurant", style: "warm" },
  { category: "restaurant", style: "elegant" },
  { category: "restaurant", style: "luxury" },
  { category: "cafe", style: "warm", primary: { primary: "#7A4B26", primaryText: "#FFFFFF" } },
  { category: "cafe", style: "modern", primary: { primary: "#0F766E", primaryText: "#FFFFFF" } },
  { category: "cafe", style: "clean", primary: { primary: "#9A5B13", primaryText: "#FFFFFF" } },
  { category: "hotel", style: "elegant" },
  { category: "hotel", style: "warm", primary: { primary: "#3F6B4E", primaryText: "#FFFFFF" } },
  { category: "hotel", style: "luxury" },
  { category: "dental_clinic", style: "clean" },
  { category: "dental_clinic", style: "modern", primary: { primary: "#2152D9", primaryText: "#FFFFFF" } },
  { category: "car_service", style: "bold", primary: { primary: "#F2A900", primaryText: "#111111" } },
  { category: "car_service", style: "clean", primary: { primary: "#1D4ED8", primaryText: "#FFFFFF" } },
  { category: "photography", style: "elegant" },
  { category: "photography", style: "modern", primary: { primary: "#111318", primaryText: "#FFFFFF" } },
  { category: "photography", style: "luxury" },
  { category: "other", style: "clean" },
  { category: "other", style: "modern" },
  { category: "other", style: "elegant" },
];

export interface TemplateSeed {
  key: string;
  category: BusinessType;
  style: StyleKey;
  sortOrder: number;
  blueprint: TemplateBlueprint;
}

function buildBlueprint(def: TemplateDefinition): TemplateBlueprint {
  const preset = STYLE_PRESETS[def.style];
  const theme: BlueprintTheme = {
    ...preset.theme,
    colors: { ...preset.theme.colors, ...def.primary },
  };
  return {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    style: def.style,
    theme,
    variants: { ...preset.variants },
    sectionOrder: CATEGORY_ORDER[def.category] ?? DEFAULT_ORDER,
  };
}

/** All built-in templates, validated. Seeded into the Template collection by `npm run db:setup`. */
export function builtInTemplates(): TemplateSeed[] {
  const perCategory = new Map<BusinessType, number>();
  return DEFINITIONS.map((def) => {
    const order = perCategory.get(def.category) ?? 0;
    perCategory.set(def.category, order + 1);
    return {
      key: `${def.category}.${def.style}`,
      category: def.category,
      style: def.style,
      sortOrder: order,
      blueprint: templateBlueprintSchema.parse(buildBlueprint(def)),
    };
  });
}

// ------------------------------------------------------------ section planning

export interface PlannedSection {
  type: SectionType;
  variant: string;
  bookingKind?: "appointment" | "table";
}

export interface SitePlan {
  sections: PlannedSection[];
  contactOptions: { form: boolean; socials: boolean };
  floatingActions: Theme["floatingActions"];
}

/**
 * Which sections a site gets, in which layout and order, from a blueprint and
 * the owner's selected features. Deterministic: generation fills these slots
 * instead of deciding the structure itself.
 */
export function planSite(blueprint: TemplateBlueprint, features: readonly Feature[]): SitePlan {
  const wanted = sectionsFor(features);
  const contactOptions = { form: false, socials: false };
  const floatingActions = { call: false, whatsapp: false };
  let bookingKind: "appointment" | "table" = "appointment";

  for (const feature of features) {
    const effect = FEATURE_EFFECTS[feature];
    if ("section" in effect) {
      if (effect.bookingKind === "table") bookingKind = "table";
    } else if ("contactOption" in effect) {
      contactOptions[effect.contactOption] = true;
    } else {
      floatingActions[effect.floating] = true;
    }
  }
  const body = blueprint.sectionOrder.filter((type) => wanted.includes(type));
  const sections: PlannedSection[] = [
    { type: "navigation", variant: blueprint.variants.navigation },
    { type: "hero", variant: blueprint.variants.hero },
    ...body.map((type) => ({
      type,
      variant: blueprint.variants[type],
      ...(type === "booking" && { bookingKind }),
    })),
    { type: "footer", variant: blueprint.variants.footer },
  ];
  return { sections, contactOptions, floatingActions };
}
