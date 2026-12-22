import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { MEDIA_ROLES } from "@/lib/domain";

const mediaSchema = new Schema(
  {
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    /** Storage prefix; each size is stored at `{storageKey}/{width}.webp`. */
    storageKey: { type: String, required: true, maxlength: 500 },
    /** Public URL of the largest size. */
    url: { type: String, required: true, maxlength: 2048 },
    /** Stored widths, ascending, for responsive srcset. */
    widths: { type: [Number], default: [] },
    role: { type: String, enum: MEDIA_ROLES, default: "gallery", required: true },
    mimeType: { type: String, required: true, maxlength: 100 },
    sizeBytes: { type: Number, required: true, min: 0 },
    width: { type: Number, min: 0 },
    height: { type: Number, min: 0 },
    alt: { type: String, maxlength: 300 },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

mediaSchema.index({ websiteId: 1, role: 1, order: 1 });
mediaSchema.index({ storageKey: 1 }, { unique: true });

export type MediaDoc = InferSchemaType<typeof mediaSchema>;

export const Media: Model<MediaDoc> = models.Media ?? model("Media", mediaSchema);
