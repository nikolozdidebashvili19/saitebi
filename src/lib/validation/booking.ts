import { z } from "@/lib/zod";
import { itemIdSchema, optionalText } from "./details";

const phone = z.string().trim().regex(/^\+?[\d\s()-]{6,20}$/, { message: "invalid_phone" });

const visit = {
  /** Id of the service on the published website; absent when it lists none. */
  service: optionalText(64),
  /** Id of the team member the customer chose; absent means whoever is free. */
  staff: optionalText(64),
  date: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  name: z.string().trim().min(1).max(100),
  message: optionalText(1000),
};

/** A visit booked by a customer on a published website. */
export const customerBookingSchema = z.object({
  ...visit,
  phone,
  /** Honeypot: a hidden field people never fill in. */
  company: z.string().max(200).optional(),
  /** Milliseconds between the form appearing and being sent. */
  elapsedMs: z.number().int().min(0).optional(),
});

/** A visit the owner adds, for example after a phone call. */
export const ownerBookingSchema = z.object({
  ...visit,
  phone: z.preprocess((v) => (v === "" ? undefined : v), phone.optional()),
});

export const MAX_BOOKING_CAPACITY = 10;

export const bookingSettingsSchema = z.object({
  /** Customers served at the same time. */
  capacity: z.number().int().min(1).max(MAX_BOOKING_CAPACITY),
  /** Days off, on top of the weekly hours. */
  closedDates: z.array(z.iso.date()).max(100).transform((dates) => [...new Set(dates)].sort()),
  /**
   * Team members who do only some services, by id: none at all means customers
   * cannot book them. Members not listed do everything.
   */
  staff: z.array(z.object({ id: itemIdSchema, services: z.array(itemIdSchema).max(50) })).max(30).default([]),
});
export type BookingSettings = z.infer<typeof bookingSettingsSchema>;
