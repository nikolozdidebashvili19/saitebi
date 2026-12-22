import { z } from "@/lib/zod";

/**
 * Business details the owner enters in the wizard (prices, menu, team, ...).
 * Stored as typed, in the language the owner wrote them. Generation turns
 * them into site content and must preserve them, never invent more.
 */

/** Optional text: blank form fields and stored nulls become `undefined`. */
export function optionalText(max: number) {
  return z.preprocess(
    (v) => (v === null || (typeof v === "string" && v.trim() === "") ? undefined : v),
    z.string().trim().max(max).optional(),
  );
}
const requiredText = (max: number) => z.string().trim().min(1).max(max);

export const itemIdSchema = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,39}$/);

/** Price in GEL, max two decimals. Blank means "no price shown". */
const price = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z
    .number()
    .min(0)
    .max(10_000_000)
    .refine((n) => Math.round(n * 100) === n * 100, { message: "max_two_decimals" })
    .optional(),
);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

/** One of this website's uploaded images; ownership is checked on save. */
const photoMediaId = z.preprocess(
  (v) => (v === "" || v === null ? undefined : v),
  z.string().regex(/^[a-f\d]{24}$/i).optional(),
);

export const serviceDetailSchema = z.object({
  id: itemIdSchema,
  name: requiredText(120),
  description: optionalText(400),
  price,
  priceFrom: z.boolean().default(false),
  durationMinutes: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.number().int().min(1).max(1440).optional(),
  ),
  photoMediaId,
});

export const productDetailSchema = z.object({
  id: itemIdSchema,
  name: requiredText(120),
  description: optionalText(400),
  price,
  photoMediaId,
});

export const menuItemDetailSchema = z.object({
  id: itemIdSchema,
  category: requiredText(80),
  name: requiredText(120),
  description: optionalText(400),
  price,
  photoMediaId,
});

export const teamMemberDetailSchema = z.object({
  id: itemIdSchema,
  name: requiredText(80),
  role: optionalText(80),
  bio: optionalText(400),
  photoMediaId,
});

export const MEMBERSHIP_PERIODS = ["visit", "week", "month", "quarter", "year"] as const;

export const membershipDetailSchema = z.object({
  id: itemIdSchema,
  name: requiredText(80),
  price: z.number().min(0).max(10_000_000),
  period: z.enum(MEMBERSHIP_PERIODS),
  features: z.array(requiredText(120)).max(12).default([]),
});

export const scheduleDetailSchema = z
  .object({
    id: itemIdSchema,
    day: z.number().int().min(0).max(6),
    start: time,
    end: time,
    name: requiredText(80),
    instructor: optionalText(80),
  })
  .refine((e) => e.start < e.end, { message: "end_before_start", path: ["end"] });

export const offerDetailSchema = z.object({
  id: itemIdSchema,
  title: requiredText(120),
  description: optionalText(400),
  price,
  validUntil: z.preprocess((v) => (v === "" || v === null ? undefined : v), z.iso.date().optional()),
});

export const reviewDetailSchema = z.object({
  id: itemIdSchema,
  author: requiredText(80),
  text: requiredText(400),
  rating: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.number().int().min(1).max(5).optional(),
  ),
});

export const faqDetailSchema = z.object({
  id: itemIdSchema,
  question: requiredText(200),
  answer: requiredText(1000),
});

export const businessDetailsSchema = z.object({
  services: z.array(serviceDetailSchema).max(50).default([]),
  products: z.array(productDetailSchema).max(50).default([]),
  menu: z.array(menuItemDetailSchema).max(150).default([]),
  team: z.array(teamMemberDetailSchema).max(30).default([]),
  memberships: z.array(membershipDetailSchema).max(8).default([]),
  schedule: z.array(scheduleDetailSchema).max(100).default([]),
  offers: z.array(offerDetailSchema).max(10).default([]),
  reviews: z.array(reviewDetailSchema).max(30).default([]),
  faq: z.array(faqDetailSchema).max(20).default([]),
  booking: z.object({ instructions: optionalText(400) }).default({}),
});
export type BusinessDetails = z.infer<typeof businessDetailsSchema>;
export type DetailListKey = Exclude<keyof BusinessDetails, "booking">;

/** Lists whose items can have a photo. */
export const PHOTO_LISTS = ["services", "products", "menu", "team"] as const satisfies readonly DetailListKey[];

export const EMPTY_DETAILS: BusinessDetails = businessDetailsSchema.parse({});
