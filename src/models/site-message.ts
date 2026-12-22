import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export const SITE_MESSAGE_KINDS = ["contact", "appointment", "table"] as const;

/** A contact message or booking request sent from a published website. */
const siteMessageSchema = new Schema(
  {
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    kind: { type: String, enum: SITE_MESSAGE_KINDS, required: true },
    name: { type: String, required: true, maxlength: 100 },
    phone: { type: String, maxlength: 30 },
    email: { type: String, maxlength: 254 },
    message: { type: String, maxlength: 2000 },
    date: { type: String, maxlength: 10 },
    time: { type: String, maxlength: 5 },
    guests: { type: Number, min: 1, max: 50 },
    service: { type: String, maxlength: 120 },
    /** Salted hash of the sender's IP, for rate limiting without storing the address. */
    ipHash: { type: String, required: true, maxlength: 64 },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

siteMessageSchema.index({ websiteId: 1, createdAt: -1 });
siteMessageSchema.index({ ipHash: 1, websiteId: 1, createdAt: -1 });

export type SiteMessageDoc = InferSchemaType<typeof siteMessageSchema>;

export const SiteMessage: Model<SiteMessageDoc> =
  models.SiteMessage ?? model("SiteMessage", siteMessageSchema);
