import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

/** One row per account (`_id` is the user's id) while its AI limits are being checked. */
const aiLockSchema = new Schema({
  _id: { type: Schema.Types.ObjectId, required: true },
  /** Identifies the holder, so nobody releases someone else's lock. */
  token: { type: String, required: true },
  /** A crashed holder's lock may be taken over after this. */
  until: { type: Date, required: true },
});

export type AiLockDoc = InferSchemaType<typeof aiLockSchema>;

export const AiLock: Model<AiLockDoc> = models.AiLock ?? model("AiLock", aiLockSchema);
