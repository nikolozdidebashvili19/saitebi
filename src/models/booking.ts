import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const BOOKING_STATUSES = ["confirmed", "cancelled"] as const;

/** A visit to a business, booked on its website or added by the owner. */
const bookingSchema = new Schema(
  {
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    /** Date and start time in Georgia. */
    date: { type: String, required: true, maxlength: 10 },
    time: { type: String, required: true, maxlength: 5 },
    durationMinutes: { type: Number, required: true, min: 1 },
    /** The team member who takes the visit: id on the website, and name when it was booked. None when the business has not listed anyone. */
    staffId: { type: String, maxlength: 64 },
    staff: { type: String, maxlength: 80 },
    /** Which of the customers served at the same time this is, from 0. A team member serves one at a time. */
    lane: { type: Number, required: true, min: 0 },
    /** The quarter hours of the day it occupies (see src/lib/booking.ts). */
    steps: { type: [Number], required: true },
    /** Name of the service when it was booked. */
    service: { type: String, maxlength: 120 },
    name: { type: String, required: true, maxlength: 100 },
    phone: { type: String, maxlength: 30 },
    message: { type: String, maxlength: 1000 },
    status: { type: String, enum: BOOKING_STATUSES, default: "confirmed", required: true },
    /** Salted hash of the customer's IP, for rate limiting; none when the owner added the booking. */
    ipHash: { type: String, maxlength: 64 },
  },
  { timestamps: true },
);

// The database itself refuses two bookings of the same time, however close together they arrive.
bookingSchema.index(
  { websiteId: 1, date: 1, staffId: 1, lane: 1, steps: 1 },
  { unique: true, partialFilterExpression: { status: "confirmed" } },
);
bookingSchema.index({ websiteId: 1, createdAt: -1 });

export type BookingDoc = InferSchemaType<typeof bookingSchema>;

export const Booking: Model<BookingDoc> = models.Booking ?? model("Booking", bookingSchema);
