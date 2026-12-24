import { z } from "zod";
import { BUSINESS_TYPES, type BusinessType, type Feature } from "@/lib/domain";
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

export const STYLE_KEYS = [
  "poster", "pop", "retro", "evening", "elegant", "modern", "luxury", "clean", "bold", "warm",
  "swatches", "mosaic", "pole", "week", "pass", "panels", "cloth", "seal",
  "snapshots", "receipt", "postcard", "ridge", "bubbles", "numberplate", "film", "spine",
  "pillar", "shutter", "mirror", "barbell", "comb", "cup", "balcony", "smile", "aperture", "folders",
] as const;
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

/** Background, second wall color, text, main color, the text on it, and a second color for patterns and offers. */
type Paint = [background: string, surface: string, text: string, primary: string, primaryText: string, accent?: string];

/** One `#rrggbb` color with some of another in it. */
function mix(color: string, other: string, share: number): string {
  const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const [a, b] = [channels(color), channels(other)];
  return `#${a.map((c, i) => Math.round(c * (1 - share) + b[i] * share).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** Quiet text and lines are the text color with the wall showing through, so they always belong to it. */
function paintColors([background, surface, text, primary, primaryText, accent]: Paint): BlueprintTheme["colors"] {
  return { background, surface, text, mutedText: mix(text, background, 0.14), primary, primaryText, border: mix(text, background, 0.72), ...(accent && { accent }) };
}

/** Letters, shapes and layouts. Each business's designs start from one of these. */
interface StylePreset {
  theme: Omit<BlueprintTheme, "colors">;
  variants: Variants;
}

export const STYLE_PRESETS: Record<StyleKey, StylePreset> = {
  // A sheet pasted on a street wall: capitals from edge to edge.
  poster: {
    theme: { mode: "light", fonts: { heading: "poster_sans", body: "sans" }, radius: "none", spacing: "comfortable", headings: "top" },
    variants: {
      navigation: "simple", hero: "poster", about: "statement", services: "rows", products: "grid", offers: "banner",
      gallery: "rows", team: "list", reviews: "quotes", faq: "two_column", menu: "board", memberships: "table",
      schedule: "table", booking: "split", contact: "split", map: "full_width", footer: "block",
    },
  },
  // One painted field to every edge, photo in the far corner.
  pop: {
    theme: { mode: "light", fonts: { heading: "heavy_sans", body: "friendly_sans" }, radius: "md", spacing: "comfortable", headings: "band" },
    variants: {
      navigation: "split", hero: "block", about: "image_right", services: "cards", products: "cards", offers: "banner",
      gallery: "grid", team: "cards", reviews: "cards", faq: "accordion", menu: "cards", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "boxed", footer: "block",
    },
  },
  // The entrance hall of an old Tbilisi house: a wall in two colors, a picture across the line.
  retro: {
    theme: { mode: "light", fonts: { heading: "heavy_serif", body: "sans" }, radius: "none", spacing: "comfortable", headings: "band" },
    variants: {
      navigation: "centered", hero: "framed", about: "image_left", services: "list", products: "cards", offers: "banner",
      gallery: "grid", team: "list", reviews: "cards", faq: "accordion", menu: "board", memberships: "cards",
      schedule: "table", booking: "split", contact: "split", map: "boxed", footer: "block",
    },
  },
  // A deep color after dark, thin letters at full size.
  evening: {
    theme: { mode: "dark", fonts: { heading: "soft_serif", body: "sans" }, radius: "none", spacing: "spacious", headings: "side" },
    variants: {
      navigation: "simple", hero: "poster", about: "image_left", services: "rows", products: "grid", offers: "cards",
      gallery: "carousel", team: "cards", reviews: "quotes", faq: "accordion", menu: "board", memberships: "table",
      schedule: "by_day", booking: "split", contact: "centered", map: "full_width", footer: "columns",
    },
  },
  // A title page: the name in the middle, three columns around an upright photo.
  elegant: {
    theme: { mode: "light", fonts: { heading: "classic_serif", body: "serif" }, radius: "none", spacing: "spacious", headings: "side" },
    variants: {
      navigation: "centered", hero: "centered", about: "text", services: "list", products: "grid", offers: "cards",
      gallery: "masonry", team: "list", reviews: "quotes", faq: "two_column", menu: "list", memberships: "table",
      schedule: "table", booking: "split", contact: "split", map: "boxed", footer: "columns",
    },
  },
  // The price list is the opening screen.
  modern: {
    theme: { mode: "light", fonts: { heading: "modern_sans", body: "sans" }, radius: "sm", spacing: "comfortable", headings: "side" },
    variants: {
      navigation: "simple", hero: "minimal", about: "image_right", services: "rows", products: "cards", offers: "cards",
      gallery: "grid", team: "cards", reviews: "cards", faq: "two_column", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "full_width", footer: "simple",
    },
  },
  // A full photo with the words on a panel set into its corner.
  luxury: {
    theme: { mode: "dark", fonts: { heading: "soft_serif", body: "serif" }, radius: "none", spacing: "spacious", headings: "top" },
    variants: {
      navigation: "centered", hero: "full_image", about: "image_right", services: "list", products: "grid", offers: "banner",
      gallery: "carousel", team: "cards", reviews: "quotes", faq: "two_column", menu: "list", memberships: "table",
      schedule: "table", booking: "split", contact: "centered", map: "boxed", footer: "columns",
    },
  },
  // Photo on one side, words on the other, the facts on a strip under both.
  clean: {
    theme: { mode: "light", fonts: { heading: "friendly_sans", body: "friendly_sans" }, radius: "md", spacing: "compact", headings: "side" },
    variants: {
      navigation: "simple", hero: "split", about: "text", services: "grid", products: "grid", offers: "cards",
      gallery: "grid", team: "list", reviews: "cards", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "table", booking: "split", contact: "split", map: "full_width", footer: "simple",
    },
  },
  // A workshop sign: narrow heavy letters over a full photo.
  bold: {
    theme: { mode: "dark", fonts: { heading: "condensed_sans", body: "sans" }, radius: "none", spacing: "comfortable", headings: "top" },
    variants: {
      navigation: "simple", hero: "full_image", about: "statement", services: "grid", products: "cards", offers: "banner",
      gallery: "rows", team: "cards", reviews: "cards", faq: "accordion", menu: "cards", memberships: "cards",
      schedule: "by_day", booking: "form", contact: "split", map: "full_width", footer: "block",
    },
  },
  // A courtyard in the afternoon: friendly letters and round corners.
  warm: {
    theme: { mode: "light", fonts: { heading: "friendly_sans", body: "friendly_sans" }, radius: "lg", spacing: "comfortable", headings: "top" },
    variants: {
      navigation: "simple", hero: "framed", about: "image_left", services: "cards", products: "cards", offers: "banner",
      gallery: "masonry", team: "cards", reviews: "cards", faq: "accordion", menu: "cards", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "boxed", footer: "columns",
    },
  },
  // A color chart: every service is a card of paint.
  swatches: {
    theme: { mode: "light", fonts: { heading: "light_sans", body: "sans" }, radius: "sm", spacing: "spacious", headings: "top", trim: "swatches" },
    variants: {
      navigation: "simple", hero: "swatches", about: "overlap", services: "rows", products: "cards", offers: "banner",
      gallery: "masonry", team: "cards", reviews: "quotes", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "full_width", footer: "simple",
    },
  },
  // The tiled front of the old sulphur baths.
  mosaic: {
    theme: { mode: "light", fonts: { heading: "caps_serif", body: "serif" }, radius: "none", spacing: "spacious", headings: "center", trim: "mosaic" },
    variants: {
      navigation: "centered", hero: "mosaic", about: "text", services: "list", products: "cards", offers: "banner",
      gallery: "carousel", team: "cards", reviews: "quotes", faq: "two_column", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "centered", map: "boxed", footer: "columns",
    },
  },
  // The turning pole at a barber's door.
  pole: {
    theme: { mode: "light", fonts: { heading: "condensed_sans", body: "sans" }, radius: "none", spacing: "comfortable", headings: "side", trim: "stripe" },
    variants: {
      navigation: "simple", hero: "pole", about: "image_left", services: "rows", products: "cards", offers: "banner",
      gallery: "rows", team: "cards", reviews: "cards", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "full_width", footer: "block",
    },
  },
  // The opening hours are the main picture.
  week: {
    theme: { mode: "light", fonts: { heading: "friendly_sans", body: "friendly_sans" }, radius: "sm", spacing: "compact", headings: "side", trim: "ticks" },
    variants: {
      navigation: "simple", hero: "week", about: "overlap", services: "grid", products: "cards", offers: "banner",
      gallery: "grid", team: "list", reviews: "cards", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "table", booking: "split", contact: "split", map: "full_width", footer: "simple",
    },
  },
  // A ticket with a stub to tear off.
  pass: {
    theme: { mode: "light", fonts: { heading: "heavy_sans", body: "sans" }, radius: "lg", spacing: "comfortable", headings: "top", trim: "ticket" },
    variants: {
      navigation: "simple", hero: "pass", about: "statement", services: "chips", products: "cards", offers: "banner",
      gallery: "carousel", team: "cards", reviews: "cards", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "full_width", footer: "block",
    },
  },
  // One photo seen through tall slots.
  panels: {
    theme: { mode: "light", fonts: { heading: "poster_sans", body: "sans" }, radius: "none", spacing: "comfortable", headings: "side", trim: "bars" },
    variants: {
      navigation: "split", hero: "panels", about: "overlap", services: "rows", products: "cards", offers: "banner",
      gallery: "rows", team: "list", reviews: "cards", faq: "accordion", menu: "list", memberships: "table",
      schedule: "table", booking: "split", contact: "split", map: "full_width", footer: "columns",
    },
  },
  // A Georgian blue tablecloth seen from above.
  cloth: {
    theme: { mode: "light", fonts: { heading: "heavy_serif", body: "serif" }, radius: "none", spacing: "spacious", headings: "center", trim: "cloth" },
    variants: {
      navigation: "centered", hero: "cloth", about: "text", services: "list", products: "cards", offers: "banner",
      gallery: "masonry", team: "cards", reviews: "quotes", faq: "two_column", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "boxed", footer: "block",
    },
  },
  // A wine cellar's stamp, the name around the photo.
  seal: {
    theme: { mode: "dark", fonts: { heading: "caps_serif", body: "sans" }, radius: "none", spacing: "spacious", headings: "side", trim: "vine" },
    variants: {
      navigation: "simple", hero: "seal", about: "overlap", services: "list", products: "cards", offers: "banner",
      gallery: "carousel", team: "list", reviews: "quotes", faq: "accordion", menu: "board", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "centered", map: "full_width", footer: "columns",
    },
  },
  // Snapshots lying on a colored table.
  snapshots: {
    theme: { mode: "light", fonts: { heading: "friendly_sans", body: "friendly_sans" }, radius: "lg", spacing: "comfortable", headings: "center", trim: "scallop" },
    variants: {
      navigation: "simple", hero: "snapshots", about: "image_left", services: "chips", products: "cards", offers: "banner",
      gallery: "masonry", team: "cards", reviews: "cards", faq: "accordion", menu: "cards", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "boxed", footer: "columns",
    },
  },
  // A till receipt hanging over the photo.
  receipt: {
    theme: { mode: "light", fonts: { heading: "condensed_sans", body: "sans" }, radius: "none", spacing: "compact", headings: "band", trim: "zigzag" },
    variants: {
      navigation: "split", hero: "receipt", about: "statement", services: "grid", products: "cards", offers: "banner",
      gallery: "rows", team: "list", reviews: "cards", faq: "accordion", menu: "board", memberships: "cards",
      schedule: "table", booking: "form", contact: "split", map: "full_width", footer: "simple",
    },
  },
  // A postcard with an airmail edge.
  postcard: {
    theme: { mode: "light", fonts: { heading: "classic_serif", body: "serif" }, radius: "none", spacing: "comfortable", headings: "center", trim: "airmail" },
    variants: {
      navigation: "centered", hero: "postcard", about: "image_left", services: "cards", products: "cards", offers: "banner",
      gallery: "masonry", team: "list", reviews: "quotes", faq: "two_column", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "boxed", footer: "columns",
    },
  },
  // Two painted mountain ranges in front of the view.
  ridge: {
    theme: { mode: "light", fonts: { heading: "light_sans", body: "sans" }, radius: "none", spacing: "spacious", headings: "side", trim: "ridge" },
    variants: {
      navigation: "simple", hero: "ridge", about: "overlap", services: "rows", products: "cards", offers: "banner",
      gallery: "carousel", team: "cards", reviews: "quotes", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "full_width", footer: "block",
    },
  },
  // Round photos and painted circles.
  bubbles: {
    theme: { mode: "light", fonts: { heading: "friendly_sans", body: "friendly_sans" }, radius: "lg", spacing: "comfortable", headings: "center", trim: "bubbles" },
    variants: {
      navigation: "simple", hero: "bubbles", about: "overlap", services: "chips", products: "cards", offers: "banner",
      gallery: "masonry", team: "cards", reviews: "cards", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "form", contact: "split", map: "boxed", footer: "columns",
    },
  },
  // The phone number on a number plate.
  numberplate: {
    theme: { mode: "light", fonts: { heading: "condensed_sans", body: "sans" }, radius: "sm", spacing: "compact", headings: "top", trim: "check" },
    variants: {
      navigation: "split", hero: "numberplate", about: "image_left", services: "grid", products: "cards", offers: "banner",
      gallery: "rows", team: "list", reviews: "cards", faq: "two_column", menu: "list", memberships: "cards",
      schedule: "table", booking: "split", contact: "split", map: "full_width", footer: "block",
    },
  },
  // A roll of film across the screen.
  film: {
    theme: { mode: "dark", fonts: { heading: "modern_sans", body: "sans" }, radius: "none", spacing: "comfortable", headings: "side", trim: "film" },
    variants: {
      navigation: "simple", hero: "film", about: "text", services: "rows", products: "cards", offers: "banner",
      gallery: "rows", team: "list", reviews: "quotes", faq: "two_column", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "centered", map: "full_width", footer: "simple",
    },
  },
  // The name up the side, like the spine of a book.
  spine: {
    theme: { mode: "light", fonts: { heading: "modern_sans", body: "sans" }, radius: "none", spacing: "spacious", headings: "side" },
    variants: {
      navigation: "simple", hero: "spine", about: "statement", services: "list", products: "grid", offers: "banner",
      gallery: "masonry", team: "list", reviews: "quotes", faq: "two_column", menu: "list", memberships: "table",
      schedule: "by_day", booking: "split", contact: "split", map: "full_width", footer: "block",
    },
  },
  // A carved post between a large photo and the menu.
  pillar: {
    theme: { mode: "light", fonts: { heading: "book_serif", body: "serif" }, radius: "none", spacing: "spacious", headings: "center", trim: "braid" },
    variants: {
      navigation: "centered", hero: "pillar", about: "image_right", services: "rows", products: "cards", offers: "banner",
      gallery: "rows", team: "list", reviews: "quotes", faq: "two_column", menu: "book", memberships: "table",
      schedule: "table", booking: "split", contact: "centered", map: "full_width", footer: "block",
    },
  },
  // A steel roller shutter going up over the workshop.
  shutter: {
    theme: { mode: "dark", fonts: { heading: "caps_sans", body: "sans" }, radius: "none", spacing: "compact", headings: "top", trim: "hazard" },
    variants: {
      navigation: "simple", hero: "shutter", about: "image_right", services: "bays", products: "grid", offers: "cards",
      gallery: "grid", team: "list", reviews: "cards", faq: "accordion", menu: "list", memberships: "table",
      schedule: "table", booking: "split", contact: "split", map: "full_width", footer: "columns",
    },
  },
  // Oval mirrors before folds of satin.
  mirror: {
    theme: { mode: "light", fonts: { heading: "thin_serif", body: "sans" }, radius: "lg", spacing: "spacious", headings: "center" },
    variants: {
      navigation: "centered", hero: "mirror", about: "image_left", services: "couture", products: "cards", offers: "banner",
      gallery: "carousel", team: "cards", reviews: "quotes", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "form", contact: "centered", map: "boxed", footer: "simple",
    },
  },
  // A loaded bar; every membership is a weight plate.
  barbell: {
    theme: { mode: "light", fonts: { heading: "poster_sans", body: "sans" }, radius: "none", spacing: "comfortable", headings: "band", trim: "bars" },
    variants: {
      navigation: "split", hero: "barbell", about: "overlap", services: "rows", products: "grid", offers: "banner",
      gallery: "grid", team: "cards", reviews: "cards", faq: "accordion", menu: "list", memberships: "plates",
      schedule: "by_day", booking: "split", contact: "split", map: "full_width", footer: "block",
    },
  },
  // A tortoiseshell comb running into the photo.
  comb: {
    theme: { mode: "light", fonts: { heading: "heavy_serif", body: "sans" }, radius: "none", spacing: "comfortable", headings: "side", trim: "comb" },
    variants: {
      navigation: "simple", hero: "comb", about: "statement", services: "teeth", products: "cards", offers: "cards",
      gallery: "masonry", team: "list", reviews: "quotes", faq: "two_column", menu: "list", memberships: "table",
      schedule: "table", booking: "split", contact: "split", map: "boxed", footer: "columns",
    },
  },
  // A paper cup and a letter board.
  cup: {
    theme: { mode: "light", fonts: { heading: "friendly_sans", body: "friendly_sans" }, radius: "lg", spacing: "comfortable", headings: "center", trim: "scallop" },
    variants: {
      navigation: "simple", hero: "cup", about: "image_left", services: "chips", products: "grid", offers: "banner",
      gallery: "masonry", team: "cards", reviews: "cards", faq: "accordion", menu: "letterboard", memberships: "cards",
      schedule: "by_day", booking: "form", contact: "split", map: "boxed", footer: "block",
    },
  },
  // The view from a carved balcony; every room is a key.
  balcony: {
    theme: { mode: "light", fonts: { heading: "classic_serif", body: "serif" }, radius: "none", spacing: "spacious", headings: "side", trim: "lace" },
    variants: {
      navigation: "centered", hero: "balcony", about: "image_right", services: "keys", products: "cards", offers: "banner",
      gallery: "carousel", team: "list", reviews: "quotes", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "table", booking: "split", contact: "split", map: "full_width", footer: "columns",
    },
  },
  // A wide smile; every treatment is on a tooth.
  smile: {
    theme: { mode: "light", fonts: { heading: "heavy_sans", body: "friendly_sans" }, radius: "lg", spacing: "comfortable", headings: "center", trim: "teeth" },
    variants: {
      navigation: "simple", hero: "smile", about: "overlap", services: "crowns", products: "cards", offers: "banner",
      gallery: "grid", team: "cards", reviews: "cards", faq: "accordion", menu: "list", memberships: "cards",
      schedule: "by_day", booking: "form", contact: "centered", map: "boxed", footer: "simple",
    },
  },
  // A camera's iris opening on the photo, prints on a dark wall.
  aperture: {
    theme: { mode: "dark", fonts: { heading: "light_sans", body: "sans" }, radius: "none", spacing: "spacious", headings: "side" },
    variants: {
      navigation: "simple", hero: "aperture", about: "text", services: "list", products: "grid", offers: "cards",
      gallery: "wall", team: "list", reviews: "quotes", faq: "two_column", menu: "list", memberships: "table",
      schedule: "table", booking: "split", contact: "centered", map: "full_width", footer: "simple",
    },
  },
  // Open folders with tabs.
  folders: {
    theme: { mode: "light", fonts: { heading: "modern_sans", body: "sans" }, radius: "md", spacing: "comfortable", headings: "top" },
    variants: {
      navigation: "simple", hero: "folders", about: "text", services: "files", products: "cards", offers: "cards",
      gallery: "grid", team: "cards", reviews: "cards", faq: "accordion", menu: "cards", memberships: "cards",
      schedule: "by_day", booking: "split", contact: "split", map: "boxed", footer: "columns",
    },
  },
};

// ---------------------------------------------------------- section ordering

const DEFAULT_ORDER: SectionType[] = [
  "about", "services", "memberships", "schedule", "menu", "products", "offers", "team",
  "gallery", "reviews", "faq", "booking", "contact", "map",
];

const CATEGORY_ORDER: Partial<Record<BusinessType, SectionType[]>> = {
  restaurant: ["about", "menu", "offers", "team", "gallery", "products", "reviews", "booking", "faq", "contact", "map", "services", "memberships", "schedule"],
  cafe: ["about", "menu", "products", "offers", "team", "gallery", "reviews", "booking", "faq", "contact", "map", "services", "memberships", "schedule"],
  photography: ["gallery", "about", "services", "products", "offers", "reviews", "faq", "booking", "contact", "map", "team", "menu", "memberships", "schedule"],
  gym: ["about", "memberships", "services", "schedule", "team", "gallery", "offers", "reviews", "faq", "booking", "contact", "map", "menu", "products"],
  hotel: ["about", "gallery", "services", "offers", "reviews", "booking", "faq", "team", "contact", "map", "menu", "products", "memberships", "schedule"],
};

// ----------------------------------------------------------------- templates

interface Design {
  /** The look it starts from. */
  style: StyleKey;
  paint: Paint;
  /** What sets it apart from that look. */
  theme?: Partial<Omit<BlueprintTheme, "colors">>;
  variants?: Partial<Variants>;
  /** Order of its sections, when it is not the usual one of the category. */
  order?: SectionType[];
}

/**
 * The kinds of website each business can choose from, in the order owners see them. Their names are in the
 * `templateNames` messages. Colors are one family per design: quiet walls, a dark of the
 * same tone for text, a single main color and, in some, a second one. Tests keep text readable and the walls quiet.
 */
const DESIGNS: Record<BusinessType, Design[]> = {
  beauty_salon: [
    { style: "elegant", paint: ["#FBF6F5", "#F3E4E2", "#2E1A1D", "#9A4A58", "#FFFFFF"], variants: { hero: "arch" } }, // dusty rose
    { style: "modern", paint: ["#FFFFFF", "#F8F0EE", "#241A1A", "#AD4549", "#FFFFFF"] }, // coral
    { style: "pop", paint: ["#FFFFFF", "#F7EBEA", "#2C171A", "#7D2F3A", "#FFFFFF"], variants: { hero: "tiles" } }, // cranberry
    { style: "luxury", paint: ["#2B1720", "#3A212C", "#F8ECEA", "#E5BDB0", "#2B1720"] }, // plum and rose gold
    { style: "evening", paint: ["#1F2A26", "#2A3732", "#F3F1EA", "#E3B7A8", "#1F2A26"], variants: { hero: "split" } }, // dark sage and blush
    { style: "warm", paint: ["#F5F7F3", "#DDE7DB", "#1F2B22", "#4A6B52", "#FFFFFF"] }, // sage
    { style: "retro", paint: ["#F8F5F0", "#E8DED2", "#2A2420", "#6E4A3A", "#FFFFFF"], variants: { hero: "poster" } }, // mocha
    { style: "swatches", paint: ["#FFFFFF", "#F9ECF1", "#2B1220", "#A81C55", "#FFFFFF", "#FFB59E"] }, // raspberry and peach
    { style: "mosaic", paint: ["#F3F9F8", "#DAEBE8", "#0E2B2D", "#0F666A", "#FFFFFF", "#E5B34E"] }, // glazed turquoise and ochre
    // orchid and pearl
    {
      style: "mirror", paint: ["#F8F5FA", "#E9E1F0", "#2A2033", "#5F4579", "#FFFFFF", "#E6C3CF"],
      order: ["services", "about", "gallery", "team", "offers", "reviews", "products", "booking", "faq", "contact", "map", "menu", "memberships", "schedule"],
    },
  ],
  barbershop: [
    { style: "retro", paint: ["#F6F3EE", "#E2DACD", "#211D18", "#7A2E2A", "#FFFFFF"], variants: { hero: "awning" } }, // oxblood
    { style: "modern", paint: ["#FFFFFF", "#ECF1EE", "#151B19", "#1F4D40", "#FFFFFF"] }, // pine
    { style: "bold", paint: ["#1B1D1F", "#272A2D", "#F3F1EC", "#D9A05B", "#1B1D1F"], variants: { hero: "slant" } }, // charcoal and brass
    { style: "luxury", paint: ["#1E2620", "#2A342C", "#F1EFE6", "#CDB27A", "#1E2620"], variants: { hero: "printed" } }, // bottle green and gold
    { style: "poster", paint: ["#F4F4F2", "#E1E4E7", "#1A1D22", "#23395B", "#FFFFFF"] }, // navy
    { style: "pole", paint: ["#FFFFFF", "#E9EDF3", "#14213A", "#B3202E", "#FFFFFF", "#A9C4E6"] }, // red, white and navy
    { style: "week", paint: ["#F6F5F9", "#E4E1EC", "#1E1A2B", "#43327A", "#FFFFFF", "#F4C95D"], theme: { fonts: { heading: "heavy_sans", body: "sans" } } }, // violet ink and mustard
    // tortoiseshell on pale blue
    {
      style: "comb", paint: ["#F5F8F9", "#DDE8EB", "#1D1512", "#6E3312", "#FFFFFF", "#EBA64B"],
      order: ["services", "team", "about", "gallery", "reviews", "offers", "products", "booking", "faq", "contact", "map", "menu", "memberships", "schedule"],
    },
  ],
  gym: [
    { style: "bold", paint: ["#16191D", "#22272D", "#F4F6F8", "#FF8A4C", "#16191D"], variants: { hero: "slant" } }, // graphite and orange
    { style: "modern", paint: ["#FFFFFF", "#E9F1EF", "#0F1C1A", "#0E6655", "#FFFFFF"] }, // court green
    { style: "pop", paint: ["#FFFFFF", "#E8EEF4", "#101B28", "#17365C", "#FFFFFF"], variants: { hero: "tiles" } }, // deep blue
    { style: "poster", paint: ["#F3F4F5", "#E1E4E7", "#14171A", "#BF3D18", "#FFFFFF"] }, // concrete and rust
    { style: "evening", paint: ["#14222B", "#1E313C", "#F0F4F5", "#8CCFC4", "#14222B"], theme: { radius: "lg" }, variants: { hero: "arch" } }, // pool at night
    { style: "pass", paint: ["#FFFFFF", "#E6EAFA", "#0E1433", "#2B3FD0", "#FFFFFF", "#CDEB45"] }, // electric blue and lime
    { style: "panels", paint: ["#FFFFFF", "#F8EAE7", "#240F0C", "#BE2419", "#FFFFFF", "#F6B93B"] }, // boxing red and gold
    // black iron and hot orange
    {
      style: "barbell", paint: ["#FFFFFF", "#ECECEE", "#101014", "#101014", "#FFFFFF", "#FF6A2B"],
      order: ["memberships", "about", "schedule", "team", "offers", "services", "gallery", "reviews", "faq", "booking", "contact", "map", "menu", "products"],
    },
  ],
  restaurant: [
    { style: "retro", paint: ["#F9F5EE", "#EADFCC", "#2B1D14", "#7C2D22", "#FFFFFF"] }, // red wine
    { style: "modern", paint: ["#FFFFFF", "#F6F1ED", "#1F1A17", "#8F3B26", "#FFFFFF"], variants: { menu: "cards" } }, // clay
    { style: "luxury", paint: ["#2A1618", "#3A2022", "#F6ECE4", "#DDB58A", "#2A1618"], variants: { hero: "centered" } }, // saperavi and amber
    { style: "evening", paint: ["#1C2A22", "#283A30", "#F4F0E4", "#E2B268", "#1C2A22"], variants: { hero: "split" } }, // vineyard and candlelight
    { style: "poster", paint: ["#FAF5F1", "#F2E3D8", "#2A1611", "#A83A22", "#FFFFFF"], variants: { hero: "plate", about: "image_right" } }, // paprika
    { style: "bold", paint: ["#1F2023", "#2C2E32", "#F5F2EC", "#E98A5B", "#1F2023"] }, // embers
    { style: "elegant", paint: ["#F6F8F5", "#E3EAE1", "#1E2620", "#3F5B45", "#FFFFFF"], variants: { hero: "printed" } }, // herb garden
    { style: "warm", paint: ["#F8F8F1", "#E7E9D3", "#23291A", "#56682F", "#FFFFFF"], variants: { hero: "arch" } }, // olive
    { style: "cloth", paint: ["#FFFFFF", "#E6ECF7", "#101D3F", "#1D3A8A", "#FFFFFF", "#F29A7E"] }, // tablecloth blue and pomegranate
    { style: "seal", paint: ["#271A12", "#38281D", "#FAF0E2", "#F0A94A", "#271A12", "#DB7355"] }, // amber wine and clay
    // saperavi, parchment and old brass
    {
      style: "pillar", paint: ["#FAF6EE", "#EFE6D8", "#2A1B16", "#4B161C", "#FBF4E8", "#CDA76A"],
      order: ["menu", "about", "gallery", "offers", "team", "reviews", "booking", "faq", "contact", "map", "products", "services", "memberships", "schedule"],
    },
  ],
  cafe: [
    { style: "elegant", paint: ["#FAF6F6", "#EFE3E2", "#2D2022", "#7B4250", "#FFFFFF"] }, // berry
    { style: "modern", paint: ["#FFFFFF", "#F6F0EB", "#241A14", "#9A4F2B", "#FFFFFF"] }, // cinnamon
    { style: "warm", paint: ["#FBF6EE", "#F1E2CA", "#33210F", "#8A4B1F", "#FFFFFF"], variants: { hero: "awning" } }, // caramel
    { style: "pop", paint: ["#FFFFFF", "#E8F0F1", "#1B2A30", "#2F5D6B", "#FFFFFF"], variants: { hero: "plate" } }, // enamel cup blue
    { style: "retro", paint: ["#F7F6EF", "#E1E3D0", "#26281C", "#4C5B34", "#FFFFFF"], variants: { hero: "printed" } }, // green tea
    { style: "snapshots", paint: ["#FFFFFF", "#EAF4F9", "#1C2A33", "#C0400C", "#FFFFFF", "#A8D8EA"] }, // morning sky and orange
    { style: "receipt", paint: ["#F3F6F4", "#DFE7E2", "#16201C", "#0E5C46", "#FFFFFF", "#F5B8C4"] }, // bottle green and pink
    // butter and cocoa
    {
      style: "cup", paint: ["#FFFDF7", "#FBF1D4", "#31180F", "#6B2F1C", "#FFFFFF", "#F8D15C"],
      order: ["menu", "offers", "about", "products", "gallery", "team", "reviews", "booking", "faq", "contact", "map", "services", "memberships", "schedule"],
    },
  ],
  hotel: [
    { style: "elegant", paint: ["#F5F8F9", "#DFE8EB", "#17262C", "#2F5A6B", "#FFFFFF"] }, // mountain air
    { style: "modern", paint: ["#FFFFFF", "#EDF2F0", "#14201E", "#2C5A52", "#FFFFFF"] }, // eucalyptus
    { style: "luxury", paint: ["#15262C", "#20353C", "#F0F2EE", "#D9BC8C", "#15262C"] }, // lake at dusk and sand
    { style: "evening", paint: ["#1B2436", "#273249", "#F2F0EA", "#E0B98A", "#1B2436"] }, // night sky and lamplight
    { style: "retro", paint: ["#F6F5F0", "#DFE1D6", "#22261F", "#3E5646", "#FFFFFF"] }, // pine forest
    { style: "warm", paint: ["#FBF8F2", "#F0E4D1", "#2E2216", "#855424", "#FFFFFF"], variants: { hero: "arch" } }, // wooden balcony
    { style: "clean", paint: ["#FFFFFF", "#E7EFF3", "#132430", "#24557A", "#FFFFFF"] }, // sea
    { style: "postcard", paint: ["#FFFFFF", "#E1EEF5", "#12304A", "#BF3B2B", "#FFFFFF", "#9CC9E3"] }, // airmail red and sky
    { style: "ridge", paint: ["#FAF6F9", "#EBDFE9", "#2A1A2E", "#7E2B5C", "#FFFFFF", "#F3B27A"] }, // rhododendron and sunset
    // painted wood and rose plaster
    {
      style: "balcony", paint: ["#FCF5F1", "#F2DFD6", "#1C2A26", "#17594F", "#FFFFFF", "#E3A65B"],
      order: ["services", "about", "gallery", "reviews", "offers", "booking", "faq", "contact", "map", "team", "menu", "products", "memberships", "schedule"],
    },
  ],
  dental_clinic: [
    { style: "elegant", paint: ["#F5F9F8", "#DDEBE7", "#17302B", "#2F6F62", "#FFFFFF"] }, // mint
    { style: "modern", paint: ["#FFFFFF", "#E9F0FA", "#101D33", "#2458B8", "#FFFFFF"] }, // clear blue
    { style: "clean", paint: ["#FFFFFF", "#E4F1F0", "#0F2626", "#12686A", "#FFFFFF"] }, // teal
    { style: "pop", paint: ["#FFFFFF", "#E8F2F9", "#14263A", "#2A6B9E", "#FFFFFF"], theme: { radius: "lg", fonts: { heading: "friendly_sans", body: "friendly_sans" } }, variants: { hero: "plate" } }, // sky blue
    { style: "bubbles", paint: ["#FFFFFF", "#E2F3EC", "#221A3D", "#6A3FB5", "#FFFFFF", "#FFD25E"] }, // violet, mint and lemon
    { style: "week", paint: ["#FFFFFF", "#E9E8F8", "#171638", "#3D3BA8", "#FFFFFF", "#9FE0CF"] }, // indigo and mint
    // navy and healthy pink
    {
      style: "smile", paint: ["#FFFFFF", "#FFECEC", "#15224A", "#1F3478", "#FFFFFF", "#FFA9AE"],
      order: ["services", "team", "about", "faq", "reviews", "offers", "gallery", "booking", "contact", "map", "products", "menu", "memberships", "schedule"],
    },
  ],
  car_service: [
    { style: "clean", paint: ["#FFFFFF", "#F4EDE8", "#211A15", "#A8450F", "#FFFFFF"] }, // copper
    { style: "modern", paint: ["#FFFFFF", "#EAEFF5", "#121A24", "#1F4B8F", "#FFFFFF"] }, // workshop blue
    { style: "bold", paint: ["#1A2029", "#262E3A", "#F2F4F7", "#F0A63C", "#1A2029"], variants: { hero: "slant" } }, // night garage and signal amber
    { style: "poster", paint: ["#F3F4F5", "#E0E4E7", "#15191D", "#B3301F", "#FFFFFF"], variants: { hero: "block" } }, // steel and red
    { style: "luxury", paint: ["#15171A", "#212429", "#F1F3F5", "#B9C7D6", "#15171A"] }, // black and silver
    { style: "numberplate", paint: ["#FFFFFF", "#E3ECE7", "#121A16", "#0B5D3B", "#FFFFFF", "#F4C430"] }, // racing green and yellow
    { style: "receipt", paint: ["#1B2733", "#283746", "#F2F6F9", "#7FD1E8", "#1B2733", "#FFB56B"], theme: { mode: "dark", headings: "side", trim: "check" }, variants: { about: "overlap", services: "rows", navigation: "simple" } }, // night blue and headlight
    // steel and warning yellow
    {
      style: "shutter", paint: ["#17191B", "#292D31", "#F4F5F2", "#FFD21F", "#17191B", "#C9D0D6"],
      order: ["services", "offers", "about", "team", "reviews", "faq", "booking", "contact", "map", "gallery", "products", "menu", "memberships", "schedule"],
    },
  ],
  photography: [
    { style: "elegant", paint: ["#F7F7F4", "#E6E7E0", "#1D1E1A", "#4E5640", "#FFFFFF"] }, // olive grey
    { style: "modern", paint: ["#FFFFFF", "#F1F1F0", "#161616", "#242424", "#FFFFFF"], variants: { hero: "tiles" } }, // black and white
    { style: "luxury", paint: ["#17181A", "#232528", "#F1F0ED", "#D8C7AE", "#17181A"] }, // darkroom and paper
    { style: "evening", paint: ["#22201F", "#302D2B", "#F4EFEA", "#E0A98A", "#22201F"], variants: { hero: "arch" } }, // golden hour
    { style: "poster", paint: ["#F3F5F7", "#E0E6EB", "#141B22", "#2F4A63", "#FFFFFF"] }, // slate blue
    { style: "film", paint: ["#141414", "#242424", "#F4F4F2", "#F2C230", "#141414", "#E8663F"] }, // film box yellow
    { style: "spine", paint: ["#FFFFFF", "#ECECF9", "#111033", "#2A24C0", "#FFFFFF", "#FF9E7A"] }, // ultramarine and apricot
    // darkroom safelight
    {
      style: "aperture", paint: ["#130C0C", "#2B1D1C", "#F8EFEC", "#FF7A62", "#130C0C"],
      order: ["gallery", "services", "about", "reviews", "offers", "booking", "faq", "contact", "map", "team", "products", "menu", "memberships", "schedule"],
    },
  ],
  other: [
    { style: "elegant", paint: ["#F6F6F9", "#E5E5EE", "#1E1D2B", "#514A78", "#FFFFFF"] }, // violet grey
    { style: "modern", paint: ["#FFFFFF", "#ECEEF8", "#171A2E", "#3B4A9C", "#FFFFFF"] }, // indigo
    { style: "clean", paint: ["#FFFFFF", "#E7F0EB", "#14241C", "#23614A", "#FFFFFF"] }, // green
    { style: "warm", paint: ["#FBF8F1", "#F0E5D0", "#2C2314", "#85551A", "#FFFFFF"], variants: { hero: "plate" } }, // honey
    { style: "poster", paint: ["#F6F5F3", "#E7E2DD", "#1E1B18", "#9E3B2A", "#FFFFFF"] }, // brick
    { style: "pass", paint: ["#FFFFFF", "#F4E9F6", "#2A1030", "#87299A", "#FFFFFF", "#FFC94D"], theme: { trim: "bars", headings: "center" }, variants: { about: "overlap", services: "cards", gallery: "masonry" } }, // theatre purple and gold
    { style: "swatches", paint: ["#F6FAFA", "#DFEDEF", "#0D2529", "#0C5F6E", "#FFFFFF", "#F7B267"], theme: { fonts: { heading: "heavy_sans", body: "sans" }, radius: "lg", headings: "band" }, variants: { services: "cards", about: "image_left" } }, // petrol and apricot
    // graphite and pistachio
    {
      style: "folders", paint: ["#FFFFFF", "#E9EEDD", "#1F2329", "#2C323B", "#FFFFFF", "#BBDC74"],
      order: ["services", "about", "team", "gallery", "offers", "reviews", "faq", "booking", "contact", "map", "products", "menu", "memberships", "schedule"],
    },
  ],
};

export interface TemplateSeed {
  key: string;
  category: BusinessType;
  style: StyleKey;
  sortOrder: number;
  blueprint: TemplateBlueprint;
}

function buildBlueprint(category: BusinessType, { style, paint, theme, variants, order }: Design): TemplateBlueprint {
  const preset = STYLE_PRESETS[style];
  return {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    style,
    theme: { ...preset.theme, ...theme, colors: paintColors(paint) },
    variants: { ...preset.variants, ...variants },
    sectionOrder: order ?? CATEGORY_ORDER[category] ?? DEFAULT_ORDER,
  };
}

/** All built-in templates, validated. Seeded into the Template collection by `npm run db:setup`. */
export function builtInTemplates(): TemplateSeed[] {
  return BUSINESS_TYPES.flatMap((category) =>
    DESIGNS[category].map((design, sortOrder) => ({
      key: `${category}.${design.style}`,
      category,
      style: design.style,
      sortOrder,
      blueprint: templateBlueprintSchema.parse(buildBlueprint(category, design)),
    })),
  );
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
