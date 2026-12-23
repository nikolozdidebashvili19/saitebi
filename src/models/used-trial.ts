import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/**
 * Remembers that a deleted account had used its free month, so signing up
 * again does not give another one. `_id` is a keyed hash of the email address;
 * the address itself is not kept.
 */
const usedTrialSchema = new Schema({
  _id: { type: String, required: true },
  usedAt: { type: Date, required: true },
});

export type UsedTrialDoc = InferSchemaType<typeof usedTrialSchema>;

export const UsedTrial: Model<UsedTrialDoc> = models.UsedTrial ?? model("UsedTrial", usedTrialSchema);
