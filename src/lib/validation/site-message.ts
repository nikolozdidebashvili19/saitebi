import { z } from "@/lib/zod";
import { SITE_MESSAGE_KINDS } from "@/models/site-message";
import { optionalText } from "./details";

const blank = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), schema.optional());

/** A message or booking request submitted from a published site's form. */
export const siteMessageSchema = z
  .object({
    kind: z.enum(SITE_MESSAGE_KINDS),
    name: z.string().trim().min(1).max(100),
    phone: blank(z.string().trim().regex(/^\+?[\d\s()-]{6,20}$/, { message: "invalid_phone" })),
    email: blank(z.email({ message: "invalid_email" }).max(254)),
    message: optionalText(2000),
    date: blank(z.iso.date()),
    time: blank(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)),
    guests: blank(z.coerce.number().int().min(1).max(50)),
    service: optionalText(120),
    /** Honeypot: a hidden field people never fill in. */
    company: z.string().max(200).optional(),
    /** Milliseconds between the form appearing and being sent. */
    elapsedMs: z.number().int().min(0).optional(),
  })
  .superRefine((m, ctx) => {
    const need = (path: string, ok: unknown) => {
      if (!ok) ctx.addIssue({ code: "custom", message: "required", path: [path] });
    };
    if (m.kind === "contact") {
      need("phone", m.phone || m.email);
      need("message", m.message);
    } else {
      need("phone", m.phone);
      need("date", m.date);
      if (m.kind === "table") need("guests", m.guests);
    }
  });
export type SiteMessageInput = z.infer<typeof siteMessageSchema>;
