import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { BUSINESS_TYPES, SITE_LOCALES } from "@/lib/domain";

const publishedMediaSchema = new Schema(
  {
    id: { type: String, required: true },
    storageKey: { type: String, required: true },
    widths: { type: [Number], default: [] },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    alt: { type: String, default: null },
  },
  { _id: false },
);

/**
 * What visitors see: a complete copy of a website taken when its owner
 * publishes. Later edits, uploads and settings changes do not touch it until
 * the next publish. At most one per website; none means not online.
 */
const publishedSiteSchema = new Schema(
  {
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true, unique: true },
    businessName: { type: String, required: true },
    businessType: { type: String, enum: BUSINESS_TYPES, required: true },
    language: { type: String, enum: SITE_LOCALES, required: true },
    secondaryLanguage: { type: String, enum: SITE_LOCALES, default: null },
    businessInfo: { type: Schema.Types.Mixed, default: () => ({}) },
    content: { type: Schema.Types.Mixed, required: true },
    /** Images the content uses. Their files are kept while they are listed here. */
    media: { type: [publishedMediaSchema], default: [] },
    versionNumber: { type: Number, required: true },
    /** Hash of everything above, to tell whether the draft has changed since. */
    fingerprint: { type: String, required: true },
    publishedAt: { type: Date, required: true },
  },
  { minimize: false },
);

export type PublishedSiteDoc = InferSchemaType<typeof publishedSiteSchema>;

export const PublishedSite: Model<PublishedSiteDoc> =
  models.PublishedSite ?? model("PublishedSite", publishedSiteSchema);
