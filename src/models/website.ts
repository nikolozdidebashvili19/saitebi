import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import {
  BUSINESS_TYPES,
  DEPLOYMENT_STATUSES,
  FEATURES,
  SITE_LOCALES,
  WEBSITE_STATUSES,
} from "@/lib/domain";

const socialLinkSchema = new Schema(
  {
    platform: { type: String, required: true, maxlength: 40 },
    url: { type: String, required: true, maxlength: 2048 },
  },
  { _id: false },
);

const workingHoursSchema = new Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    closed: { type: Boolean, default: false },
    open: { type: String, maxlength: 5 },
    close: { type: String, maxlength: 5 },
  },
  { _id: false },
);

const businessInfoSchema = new Schema(
  {
    shortDescription: { type: String, maxlength: 300 },
    fullDescription: { type: String, maxlength: 5000 },
    address: { type: String, maxlength: 300 },
    phone: { type: String, maxlength: 40 },
    email: { type: String, maxlength: 254 },
    socialLinks: { type: [socialLinkSchema], default: [] },
    workingHours: { type: [workingHoursSchema], default: [] },
    location: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
  },
  { _id: false },
);

const designPreferencesSchema = new Schema(
  {
    colors: { type: [String], default: [] },
    style: { type: String, maxlength: 60 },
    fontStyle: { type: String, maxlength: 60 },
    // null = use the template's light/dark mode
    theme: { type: String, enum: ["light", "dark", null], default: null },
    instructions: { type: String, maxlength: 1000 },
  },
  { _id: false },
);

const deploymentSchema = new Schema(
  {
    status: { type: String, enum: DEPLOYMENT_STATUSES, default: "unpublished", required: true },
    publishedVersion: { type: Number, default: null },
    publishedAt: { type: Date, default: null },
    /** When the current publish or unpublish began (a lock while status is `publishing`). */
    startedAt: { type: Date, default: null },
    lastError: { type: String, maxlength: 500, default: null },
  },
  { _id: false },
);

/** Progress of the current or last generation; phases are written as they really happen. */
const generationSchema = new Schema(
  {
    phase: { type: String, enum: ["planning", "writing", "assembling", "saving", null], default: null },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
    errorCode: { type: String, maxlength: 60, default: null },
  },
  { _id: false },
);

/** How the business takes online bookings; validated by bookingSettingsSchema. */
const bookingSettingsSchema = new Schema(
  {
    capacity: { type: Number, default: 1, min: 1 },
    closedDates: { type: [String], default: [] },
    staff: { type: [new Schema({ id: { type: String, required: true }, services: { type: [String], default: [] } }, { _id: false, id: false })], default: [] },
  },
  { _id: false },
);

const websiteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    businessName: { type: String, required: true, trim: true, maxlength: 120 },
    businessType: { type: String, enum: BUSINESS_TYPES, required: true },
    templateId: { type: Schema.Types.ObjectId, ref: "Template", default: null },
    language: { type: String, enum: SITE_LOCALES, default: "ka", required: true },
    secondaryLanguage: { type: String, enum: SITE_LOCALES, default: null },
    /** Public subdomain, assigned when first published. */
    subdomain: { type: String, lowercase: true, trim: true, maxlength: 63 },
    businessInfo: { type: businessInfoSchema, default: () => ({}) },
    selectedFeatures: { type: [{ type: String, enum: FEATURES }], default: [] },
    /** Owner-entered services, menu, team, ...; validated by businessDetailsSchema on every write. */
    details: { type: Schema.Types.Mixed, default: () => ({}) },
    designPreferences: { type: designPreferencesSchema, default: () => ({}) },
    booking: { type: bookingSettingsSchema, default: () => ({}) },
    /** Structured site content; validated against the content schema before every write. */
    content: { type: Schema.Types.Mixed, default: null },
    currentVersion: { type: Number, default: 0, min: 0 },
    /** Increments on every content write; editors send the revision they edited so stale tabs cannot overwrite. */
    contentRevision: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: WEBSITE_STATUSES, default: "draft", required: true },
    /** Last completed wizard step, so the wizard can resume. */
    wizardStep: { type: Number, default: 0, min: 0 },
    deployment: { type: deploymentSchema, default: () => ({}) },
    generation: { type: generationSchema, default: () => ({}) },
  },
  { timestamps: true, minimize: false },
);

websiteSchema.index({ userId: 1, createdAt: -1 });
websiteSchema.index({ createdAt: -1 });
websiteSchema.index({ subdomain: 1 }, { unique: true, sparse: true });
websiteSchema.index({ "deployment.status": 1 });

export type WebsiteDoc = InferSchemaType<typeof websiteSchema>;

export const Website: Model<WebsiteDoc> = models.Website ?? model("Website", websiteSchema);
