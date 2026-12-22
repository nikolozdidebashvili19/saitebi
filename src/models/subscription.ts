import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { LIVE_SUBSCRIPTION_STATUSES, SUBSCRIPTION_STATUSES } from "@/lib/domain";

const subscriptionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    provider: { type: String, required: true, maxlength: 40 },
    providerSubscriptionId: { type: String, maxlength: 200 },
    providerCustomerId: { type: String, maxlength: 200 },
    status: { type: String, enum: SUBSCRIPTION_STATUSES, required: true },
    /**
     * True while the subscription occupies the website's single slot.
     * Derived from `status`; a unique partial index on it prevents duplicates.
     */
    live: { type: Boolean, required: true },
    /** Price in tetri (1 GEL = 100 tetri) to avoid floating point. */
    priceMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, default: "GEL", maxlength: 3 },
    trialStart: { type: Date, default: null },
    trialEnd: { type: Date, default: null },
    currentPeriodEnd: { type: Date, default: null },
    /** After a failed payment the site stays up until this date. */
    graceUntil: { type: Date, default: null },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    canceledAt: { type: Date, default: null },
    /** The open payment page of an `incomplete` subscription. */
    checkout: {
      type: new Schema(
        {
          startedAt: { type: Date, required: true },
          trialDays: { type: Number, required: true, min: 0 },
          url: { type: String, default: null, maxlength: 2048 },
        },
        { _id: false },
      ),
      default: null,
    },
    /** When the owner agreed to monthly payments. */
    consentAt: { type: Date, default: null },
    /** Time of the newest provider event applied, so late ones cannot undo it. */
    lastEventAt: { type: Date, default: null },
    trialReminderAt: { type: Date, default: null },
  },
  { timestamps: true },
);

subscriptionSchema.index(
  { websiteId: 1 },
  { unique: true, partialFilterExpression: { live: true } },
);
subscriptionSchema.index({ userId: 1, status: 1 });
subscriptionSchema.index(
  { provider: 1, providerSubscriptionId: 1 },
  { unique: true, partialFilterExpression: { providerSubscriptionId: { $type: "string" } } },
);
subscriptionSchema.index({ status: 1, trialEnd: 1 });

export function isLiveStatus(status: string): boolean {
  return (LIVE_SUBSCRIPTION_STATUSES as readonly string[]).includes(status);
}

subscriptionSchema.pre("validate", function () {
  this.live = isLiveStatus(this.status);
});

export type SubscriptionDoc = InferSchemaType<typeof subscriptionSchema>;

export const Subscription: Model<SubscriptionDoc> =
  models.Subscription ?? model("Subscription", subscriptionSchema);
