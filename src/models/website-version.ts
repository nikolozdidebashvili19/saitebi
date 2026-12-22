import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { VERSION_SOURCES } from "@/lib/domain";

const websiteVersionSchema = new Schema(
  {
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    versionNumber: { type: Number, required: true, min: 1 },
    content: { type: Schema.Types.Mixed, required: true },
    source: { type: String, enum: VERSION_SOURCES, required: true },
    /** Short description of the change, e.g. the user's edit instruction. */
    note: { type: String, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, minimize: false },
);

websiteVersionSchema.index({ websiteId: 1, versionNumber: -1 }, { unique: true });

export type WebsiteVersionDoc = InferSchemaType<typeof websiteVersionSchema>;

export const WebsiteVersion: Model<WebsiteVersionDoc> =
  models.WebsiteVersion ?? model("WebsiteVersion", websiteVersionSchema);
