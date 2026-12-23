import { isAllDay } from "@/lib/working-hours";
import { z } from "@/lib/zod";
import { BUSINESS_TYPES, FEATURES, SITE_LOCALES } from "@/lib/domain";
import { bookingSettingsSchema } from "./booking";
import { businessDetailsSchema, optionalText } from "./details";

/**
 * Input schemas for website data. Shared by forms and API routes; the server
 * always re-validates. Fields owned by the system (userId, content, status,
 * deployment, subdomain) are deliberately absent so they cannot be mass-assigned.
 */

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

/** Treats blank form fields as "not provided". */
const blank = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());

const httpUrl = z.url({ protocol: /^https?$/ }).max(2048);
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const SOCIAL_PLATFORMS = ["instagram", "facebook", "tiktok", "website"] as const;

export const workingHoursSchema = z
  .object({
    day: z.number().int().min(0).max(6),
    closed: z.boolean().default(false),
    open: blank(time),
    close: blank(time),
  })
  .refine((h) => h.closed || (h.open && h.close), { message: "hours_required", path: ["open"] })
  // Closing earlier than opening means the next day (18:00–02:00); midnight to midnight is around the clock.
  .refine((h) => h.closed || !h.open || h.open !== h.close || isAllDay(h), { message: "same_times", path: ["close"] });

export const businessInfoSchema = z.object({
  shortDescription: optionalText(300),
  fullDescription: optionalText(5000),
  address: optionalText(300),
  phone: blank(z.string().trim().regex(/^\+?[\d\s()-]{6,20}$/, { message: "invalid_phone" })),
  email: blank(z.email({ message: "invalid_email" }).max(254)),
  socialLinks: z
    .array(z.object({ platform: z.enum(SOCIAL_PLATFORMS), url: httpUrl }))
    .max(SOCIAL_PLATFORMS.length)
    .refine((links) => new Set(links.map((l) => l.platform)).size === links.length, {
      message: "duplicate_platform",
    })
    .default([]),
  workingHours: z
    .array(workingHoursSchema)
    .max(7)
    .refine((days) => new Set(days.map((d) => d.day)).size === days.length, {
      message: "duplicate_day",
    })
    .default([]),
  location: z
    .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
    .optional(),
});
export type BusinessInfoInput = z.infer<typeof businessInfoSchema>;

export const DESIGN_STYLES = ["minimal", "elegant", "modern", "luxurious", "warm", "bold"] as const;
export const FONT_STYLES = ["classic", "modern", "friendly"] as const;

export const designPreferencesSchema = z.object({
  colors: z
    .array(z.string().regex(/^#[\da-f]{6}$/i))
    .max(3)
    .default([]),
  style: blank(z.enum(DESIGN_STYLES)),
  fontStyle: blank(z.enum(FONT_STYLES)),
  /** Unset means "use the template's mode". */
  theme: blank(z.enum(["light", "dark"])),
  instructions: optionalText(1000),
});

export const createWebsiteSchema = z.object({
  businessName: z.string().trim().min(1).max(120),
  businessType: z.enum(BUSINESS_TYPES),
  language: z.enum(SITE_LOCALES).default("ka"),
});
export type CreateWebsiteInput = z.infer<typeof createWebsiteSchema>;

export const updateWebsiteSchema = z
  .object({
    businessName: z.string().trim().min(1).max(120),
    businessType: z.enum(BUSINESS_TYPES),
    templateId: objectIdSchema.nullable(),
    language: z.enum(SITE_LOCALES),
    secondaryLanguage: z.enum(SITE_LOCALES).nullable(),
    businessInfo: businessInfoSchema,
    selectedFeatures: z.array(z.enum(FEATURES)).max(FEATURES.length),
    details: businessDetailsSchema,
    designPreferences: designPreferencesSchema,
    booking: bookingSettingsSchema,
    /** Furthest wizard step completed; the server never moves it backwards. */
    wizardStep: z.number().int().min(0).max(20),
  })
  .partial()
  .refine((v) => !v.secondaryLanguage || v.secondaryLanguage !== v.language, {
    message: "secondary_language_same_as_primary",
    path: ["secondaryLanguage"],
  });
export type UpdateWebsiteInput = z.input<typeof updateWebsiteSchema>;
