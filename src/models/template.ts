import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { BUSINESS_TYPES, FEATURES } from "@/lib/domain";

const localizedSchema = new Schema(
  {
    ka: { type: String, required: true, maxlength: 200 },
    en: { type: String, required: true, maxlength: 200 },
  },
  { _id: false },
);

const templateSchema = new Schema(
  {
    /** Stable identifier used in code and seeds, e.g. `beauty_salon.elegant`. */
    key: { type: String, required: true, maxlength: 80 },
    name: { type: localizedSchema, required: true },
    description: { type: localizedSchema, required: true },
    category: { type: String, enum: BUSINESS_TYPES, required: true },
    previewImage: { type: String, maxlength: 2048 },
    /** Starting content structure; same schema as `Website.content`. */
    structure: { type: Schema.Types.Mixed, required: true },
    supportedFeatures: { type: [{ type: String, enum: FEATURES }], default: [] },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

templateSchema.index({ key: 1 }, { unique: true });
templateSchema.index({ category: 1, isActive: 1, sortOrder: 1 });

export type TemplateDoc = InferSchemaType<typeof templateSchema>;

export const Template: Model<TemplateDoc> =
  models.Template ?? model("Template", templateSchema);
