import { FEATURES, type BusinessType, type Feature } from "@/lib/domain";
import type { SectionType } from "./content-schema";

/**
 * What each wizard feature turns into on the website. Most add a section;
 * some only switch on a part of the contact section or a floating button.
 */
export type FeatureEffect =
  | { section: SectionType; bookingKind?: "appointment" | "table" }
  | { contactOption: "form" | "socials" }
  | { floating: "call" | "whatsapp" };

export const FEATURE_EFFECTS: Record<Feature, FeatureEffect> = {
  about: { section: "about" },
  contact: { section: "contact" },
  map: { section: "map" },
  gallery: { section: "gallery" },
  reviews: { section: "reviews" },
  faq: { section: "faq" },
  social_links: { contactOption: "socials" },
  services: { section: "services" },
  products: { section: "products" },
  // Prices are shown on the service items.
  pricing: { section: "services" },
  offers: { section: "offers" },
  team: { section: "team" },
  appointment_requests: { section: "booking", bookingKind: "appointment" },
  table_reservations: { section: "booking", bookingKind: "table" },
  contact_form: { contactOption: "form" },
  whatsapp_button: { floating: "whatsapp" },
  call_button: { floating: "call" },
  menu: { section: "menu" },
  memberships: { section: "memberships" },
  // Programs are rendered as a services list headed "Programs".
  training_programs: { section: "services" },
  class_schedule: { section: "schedule" },
};

/** The sections the features add, in the order given. */
export function sectionsFor(features: readonly Feature[]): SectionType[] {
  const sections = features.flatMap((feature) => {
    const effect = FEATURE_EFFECTS[feature];
    if ("section" in effect) return [effect.section];
    // A contact form or social links need somewhere to live.
    return "contactOption" in effect ? ["contact" as const] : [];
  });
  return [...new Set(sections)];
}

const GENERAL: Feature[] = [
  "about",
  "contact",
  "map",
  "gallery",
  "reviews",
  "faq",
  "social_links",
  "contact_form",
  "whatsapp_button",
  "call_button",
];

interface CategoryConfig {
  /** Features offered in the wizard for this category, in display order. */
  available: Feature[];
  /** Pre-selected in the wizard; the owner can change them. */
  recommended: Feature[];
}

export const CATEGORY_FEATURES: Record<BusinessType, CategoryConfig> = {
  beauty_salon: {
    available: ["services", "pricing", "team", "appointment_requests", "offers", ...GENERAL],
    recommended: ["about", "services", "pricing", "team", "gallery", "appointment_requests", "contact", "map", "social_links", "call_button", "whatsapp_button"],
  },
  barbershop: {
    available: ["services", "pricing", "team", "appointment_requests", "offers", ...GENERAL],
    recommended: ["about", "services", "pricing", "team", "gallery", "appointment_requests", "contact", "map", "social_links", "call_button"],
  },
  gym: {
    available: ["memberships", "training_programs", "class_schedule", "team", "offers", "services", ...GENERAL],
    recommended: ["about", "memberships", "training_programs", "class_schedule", "team", "gallery", "contact", "contact_form", "map", "call_button"],
  },
  restaurant: {
    available: ["menu", "table_reservations", "offers", "team", ...GENERAL],
    recommended: ["about", "menu", "gallery", "table_reservations", "contact", "map", "social_links", "call_button"],
  },
  cafe: {
    available: ["menu", "products", "offers", "table_reservations", ...GENERAL],
    recommended: ["about", "menu", "gallery", "contact", "map", "social_links"],
  },
  hotel: {
    available: ["services", "offers", "appointment_requests", "team", ...GENERAL],
    recommended: ["about", "services", "gallery", "reviews", "appointment_requests", "contact", "map", "whatsapp_button"],
  },
  dental_clinic: {
    available: ["services", "pricing", "team", "appointment_requests", "offers", ...GENERAL],
    recommended: ["about", "services", "team", "appointment_requests", "faq", "contact", "map", "call_button"],
  },
  car_service: {
    available: ["services", "pricing", "appointment_requests", "offers", "team", ...GENERAL],
    recommended: ["about", "services", "pricing", "appointment_requests", "contact", "map", "call_button", "whatsapp_button"],
  },
  photography: {
    available: ["services", "pricing", "products", "offers", ...GENERAL],
    recommended: ["about", "gallery", "services", "pricing", "contact", "contact_form", "social_links"],
  },
  other: {
    available: ["services", "products", "pricing", "offers", "team", "appointment_requests", ...GENERAL],
    recommended: ["about", "services", "gallery", "contact", "map"],
  },
};

/** Features the wizard may offer for a category, minus any the admin disabled. */
export function availableFeatures(category: BusinessType, disabled: readonly string[] = []): Feature[] {
  return CATEGORY_FEATURES[category].available.filter((f) => !disabled.includes(f));
}

/** Drops features the category does not offer (e.g. after the owner changes business type). */
export function sanitizeFeatures(
  category: BusinessType,
  selected: readonly string[],
  disabled: readonly string[] = [],
): Feature[] {
  const allowed = new Set(availableFeatures(category, disabled));
  return FEATURES.filter((f) => allowed.has(f) && selected.includes(f));
}
