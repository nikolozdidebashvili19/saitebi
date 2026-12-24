import { z } from "@/lib/zod";

/**
 * Structured content of a generated website. This is the single contract
 * between AI generation (ticket 09), the editor (11–12) and the renderer (10):
 * websites are data rendered by a fixed component library, never AI-written code.
 *
 * Business facts (phone, email, address, hours, socials, location) are NOT
 * stored here. Sections that show them read `Website.businessInfo` when
 * rendering, so the AI can never invent them and the owner edits them once.
 */

export const CONTENT_SCHEMA_VERSION = 1;

// ---------------------------------------------------------------- primitives

/** Stable id of a section or list item; the editor targets these. */
export const nodeIdSchema = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,39}$/);

/** Text in the site's languages. At least one language must be filled in. */
export function localized(max: number) {
  return z
    .object({
      ka: z.string().trim().max(max).optional(),
      en: z.string().trim().max(max).optional(),
    })
    .refine((t) => Boolean(t.ka || t.en), { message: "empty_text" });
}
export type LocalizedText = z.infer<ReturnType<typeof localized>>;

const SHORT = 120;
const MEDIUM = 400;
const LONG = 3000;

/** A reference to an image the owner uploaded. Never an external URL. */
export const imageRefSchema = z.object({
  mediaId: z.string().regex(/^[a-f\d]{24}$/i),
  alt: localized(SHORT).optional(),
});
export type ImageRef = z.infer<typeof imageRefSchema>;

export const priceSchema = z.object({
  /** Amount in GEL; at most two decimals. */
  amount: z
    .number()
    .min(0)
    .max(10_000_000)
    .refine((n) => Math.round(n * 100) === n * 100, { message: "max_two_decimals" }),
  currency: z.literal("GEL").default("GEL"),
  /** Shows "from 30 ₾" instead of "30 ₾". */
  from: z.boolean().default(false),
});

/**
 * A button or link. Phone, WhatsApp and email actions take their target from
 * the business info, so a generated site cannot dial an invented number.
 */
export const actionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("section"), label: localized(40), target: nodeIdSchema }),
  z.object({ kind: z.literal("phone"), label: localized(40) }),
  z.object({ kind: z.literal("whatsapp"), label: localized(40) }),
  z.object({ kind: z.literal("email"), label: localized(40) }),
  z.object({
    kind: z.literal("url"),
    label: localized(40),
    href: z.url({ protocol: /^https$/ }).max(2048),
  }),
]);
export type Action = z.infer<typeof actionSchema>;

// --------------------------------------------------------------------- theme

const hex = z.string().regex(/^#[\da-f]{6}$/i);

/** Font pairings. Each pairs a Latin font with a Georgian-capable one (see ticket 10). */
export const HEADING_FONTS = [
  "classic_serif",
  "soft_serif",
  "modern_sans",
  "friendly_sans",
  "condensed_sans",
  "poster_sans",
  "heavy_sans",
  "heavy_serif",
  "light_sans",
  "caps_serif",
  "caps_sans",
  "thin_serif",
  "book_serif",
] as const;
export const BODY_FONTS = ["sans", "serif", "friendly_sans"] as const;

/** Patterns that run across the page; drawn in site/patterns.tsx. */
export const TRIMS = ["cloth", "mosaic", "stripe", "zigzag", "film", "ticket", "airmail", "ridge", "check", "bubbles", "scallop", "bars", "ticks", "vine", "swatches", "braid", "hazard", "comb", "lace", "teeth"] as const;
export type Trim = (typeof TRIMS)[number];

export const themeSchema = z.object({
  mode: z.enum(["light", "dark"]),
  colors: z.object({
    background: hex,
    surface: hex,
    text: hex,
    mutedText: hex,
    primary: hex,
    primaryText: hex,
    border: hex,
    /** A second color, for patterns and the offers; designs without one use the main color. */
    accent: hex.optional(),
  }),
  fonts: z.object({ heading: z.enum(HEADING_FONTS), body: z.enum(BODY_FONTS) }),
  radius: z.enum(["none", "sm", "md", "lg"]),
  spacing: z.enum(["compact", "comfortable", "spacious"]),
  /** Where section headings stand: above the content, beside it, on a painted band, or in the middle. */
  headings: z.enum(["top", "side", "band", "center"]).default("top"),
  /** Pattern above the footer. */
  trim: z.enum(TRIMS).optional(),
  /** Floating contact buttons; numbers come from the business info. */
  floatingActions: z.object({ call: z.boolean(), whatsapp: z.boolean() }),
});
export type Theme = z.infer<typeof themeSchema>;

// ------------------------------------------------------------------ sections

const itemId = nodeIdSchema;
const list = <T extends z.ZodType>(item: T, max = 50) => z.array(item).max(max);

function section<T extends string, V extends readonly [string, ...string[]], P extends z.ZodRawShape>(
  type: T,
  variants: V,
  props: P,
) {
  return z.object({
    id: nodeIdSchema,
    type: z.literal(type),
    variant: z.enum(variants),
    props: z.object(props),
  });
}

export const SECTION_VARIANTS = {
  navigation: ["simple", "centered", "split"],
  hero: ["full_image", "split", "centered", "minimal", "poster", "block", "framed", "awning", "plate", "slant", "printed", "tiles", "arch", "swatches", "mosaic", "pole", "week", "pass", "panels", "cloth", "seal", "snapshots", "receipt", "postcard", "ridge", "bubbles", "numberplate", "film", "spine", "pillar", "shutter", "mirror", "barbell", "comb", "cup", "balcony", "smile", "aperture", "folders"],
  about: ["text", "image_left", "image_right", "statement", "overlap"],
  services: ["list", "cards", "grid", "rows", "chips", "bays", "couture", "teeth", "keys", "crowns", "files"],
  products: ["cards", "grid"],
  offers: ["cards", "banner"],
  gallery: ["grid", "masonry", "carousel", "rows", "wall"],
  team: ["cards", "list"],
  reviews: ["cards", "quotes"],
  faq: ["accordion", "two_column"],
  menu: ["list", "cards", "board", "book", "letterboard"],
  memberships: ["cards", "table", "plates"],
  schedule: ["table", "by_day"],
  booking: ["form", "split"],
  contact: ["split", "centered"],
  map: ["full_width", "boxed"],
  footer: ["simple", "columns", "block"],
} as const;
export type SectionType = keyof typeof SECTION_VARIANTS;
export const SECTION_TYPES = Object.keys(SECTION_VARIANTS) as SectionType[];
const V = SECTION_VARIANTS;

export const sectionSchema = z.discriminatedUnion("type", [
  section("navigation", V.navigation, {
    logo: imageRefSchema.nullable(),
    links: list(z.object({ label: localized(40), target: nodeIdSchema }), 8),
    cta: actionSchema.nullable(),
  }),
  section("hero", V.hero, {
    eyebrow: localized(SHORT).optional(),
    heading: localized(SHORT),
    subheading: localized(MEDIUM).optional(),
    image: imageRefSchema.nullable(),
    primaryAction: actionSchema.nullable(),
    secondaryAction: actionSchema.nullable(),
  }),
  section("about", V.about, {
    heading: localized(SHORT),
    body: localized(LONG),
    image: imageRefSchema.nullable(),
    highlights: list(z.object({ id: itemId, value: localized(20), label: localized(60) }), 4),
  }),
  section("services", V.services, {
    heading: localized(SHORT),
    intro: localized(MEDIUM).optional(),
    items: list(
      z.object({
        id: itemId,
        name: localized(SHORT),
        description: localized(MEDIUM).optional(),
        price: priceSchema.optional(),
        durationMinutes: z.number().int().min(1).max(24 * 60).optional(),
        image: imageRefSchema.nullable().optional(),
      }),
    ),
  }),
  section("products", V.products, {
    heading: localized(SHORT),
    intro: localized(MEDIUM).optional(),
    items: list(
      z.object({
        id: itemId,
        name: localized(SHORT),
        description: localized(MEDIUM).optional(),
        price: priceSchema.optional(),
        image: imageRefSchema.nullable().optional(),
      }),
    ),
  }),
  section("offers", V.offers, {
    heading: localized(SHORT),
    items: list(
      z.object({
        id: itemId,
        title: localized(SHORT),
        description: localized(MEDIUM).optional(),
        price: priceSchema.optional(),
        validUntil: z.iso.date().optional(),
      }),
      10,
    ),
  }),
  section("gallery", V.gallery, {
    heading: localized(SHORT).optional(),
    images: list(imageRefSchema, 60),
  }),
  section("team", V.team, {
    heading: localized(SHORT),
    intro: localized(MEDIUM).optional(),
    members: list(
      z.object({
        id: itemId,
        name: localized(80),
        role: localized(80).optional(),
        bio: localized(MEDIUM).optional(),
        photo: imageRefSchema.nullable(),
      }),
      30,
    ),
  }),
  section("reviews", V.reviews, {
    heading: localized(SHORT),
    /** Only reviews the owner provided; generation must never invent these. */
    items: list(
      z.object({
        id: itemId,
        author: z.string().trim().min(1).max(80),
        text: localized(MEDIUM),
        rating: z.number().int().min(1).max(5).optional(),
      }),
      30,
    ),
  }),
  section("faq", V.faq, {
    heading: localized(SHORT),
    items: list(z.object({ id: itemId, question: localized(200), answer: localized(1000) }), 20),
  }),
  section("menu", V.menu, {
    heading: localized(SHORT),
    intro: localized(MEDIUM).optional(),
    categories: list(
      z.object({
        id: itemId,
        name: localized(80),
        items: list(
          z.object({
            id: itemId,
            name: localized(SHORT),
            description: localized(MEDIUM).optional(),
            price: priceSchema.optional(),
            image: imageRefSchema.nullable().optional(),
          }),
          80,
        ),
      }),
      20,
    ),
  }),
  section("memberships", V.memberships, {
    heading: localized(SHORT),
    intro: localized(MEDIUM).optional(),
    plans: list(
      z.object({
        id: itemId,
        name: localized(80),
        price: priceSchema,
        period: z.enum(["visit", "week", "month", "quarter", "year"]),
        features: list(localized(SHORT), 12),
        highlighted: z.boolean().default(false),
      }),
      8,
    ),
  }),
  section("schedule", V.schedule, {
    heading: localized(SHORT),
    entries: list(
      z.object({
        id: itemId,
        day: z.number().int().min(0).max(6),
        start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
        name: localized(80),
        instructor: z.string().trim().max(80).optional(),
      }),
      100,
    ),
  }),
  section("booking", V.booking, {
    heading: localized(SHORT),
    intro: localized(MEDIUM).optional(),
    kind: z.enum(["appointment", "table"]),
    instructions: localized(MEDIUM).optional(),
  }),
  section("contact", V.contact, {
    heading: localized(SHORT),
    intro: localized(MEDIUM).optional(),
    show: z.object({
      phone: z.boolean(),
      email: z.boolean(),
      address: z.boolean(),
      hours: z.boolean(),
      socials: z.boolean(),
      form: z.boolean(),
    }),
  }),
  section("map", V.map, {
    heading: localized(SHORT).optional(),
  }),
  section("footer", V.footer, {
    tagline: localized(MEDIUM).optional(),
  }),
]);
export type Section = z.infer<typeof sectionSchema>;
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;

// ------------------------------------------------------------------- content

export const websiteContentSchema = z
  .object({
    schemaVersion: z.literal(CONTENT_SCHEMA_VERSION),
    theme: themeSchema,
    seo: z.object({ title: localized(70), description: localized(170) }),
    sections: z.array(sectionSchema).min(1).max(30),
  })
  .superRefine((content, ctx) => {
    for (const issue of structuralIssues(content.sections)) {
      ctx.addIssue({ code: "custom", message: issue.message, path: issue.path });
    }
  });
export type WebsiteContent = z.infer<typeof websiteContentSchema>;

interface Issue {
  message: string;
  path: (string | number)[];
}

/** Every node id (sections and list items) in document order. */
export function collectNodeIds(sections: Section[]): string[] {
  const ids: string[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (typeof record.id === "string") ids.push(record.id);
      Object.values(record).forEach(visit);
    }
  };
  sections.forEach(visit);
  return ids;
}

/** Rules a single field schema cannot express: ids, link targets, page structure. */
function structuralIssues(sections: Section[]): Issue[] {
  const issues: Issue[] = [];

  const ids = collectNodeIds(sections);
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) issues.push({ message: `duplicate_id:${id}`, path: ["sections"] });
    seen.add(id);
  }

  const sectionIds = new Set(sections.map((s) => s.id));
  const checkTarget = (target: string, path: Issue["path"]) => {
    if (!sectionIds.has(target)) issues.push({ message: `unknown_target:${target}`, path });
  };
  const checkAction = (action: Action | null | undefined, path: Issue["path"]) => {
    if (action?.kind === "section") checkTarget(action.target, path);
  };

  sections.forEach((s, i) => {
    const path = ["sections", i];
    if (s.type === "navigation") {
      if (i !== 0) issues.push({ message: "navigation_must_be_first", path });
      s.props.links.forEach((link, j) => checkTarget(link.target, [...path, "props", "links", j]));
      checkAction(s.props.cta, [...path, "props", "cta"]);
    }
    if (s.type === "footer" && i !== sections.length - 1) {
      issues.push({ message: "footer_must_be_last", path });
    }
    if (s.type === "hero") {
      checkAction(s.props.primaryAction, [...path, "props", "primaryAction"]);
      checkAction(s.props.secondaryAction, [...path, "props", "secondaryAction"]);
    }
  });

  for (const type of ["navigation", "footer"] as const) {
    if (sections.filter((s) => s.type === type).length > 1) {
      issues.push({ message: `multiple_${type}`, path: ["sections"] });
    }
  }
  return issues;
}

/** Media ids referenced anywhere in the content, for ownership checks before saving. */
export function collectMediaIds(content: Pick<WebsiteContent, "sections">): string[] {
  const ids = new Set<string>();
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (typeof record.mediaId === "string") ids.add(record.mediaId);
      Object.values(record).forEach(visit);
    }
  };
  content.sections.forEach(visit);
  return [...ids];
}
