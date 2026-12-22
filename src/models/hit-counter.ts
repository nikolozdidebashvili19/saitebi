import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** Counts events within a time window (`_id` names both); rows remove themselves. */
const hitCounterSchema = new Schema({
  _id: { type: String, required: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});

hitCounterSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type HitCounterDoc = InferSchemaType<typeof hitCounterSchema>;

export const HitCounter: Model<HitCounterDoc> = models.HitCounter ?? model("HitCounter", hitCounterSchema);
