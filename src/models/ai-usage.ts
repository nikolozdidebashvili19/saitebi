import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { AI_OPERATIONS, AI_USAGE_STATUSES } from "@/lib/domain";

const aiUsageSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    websiteId: { type: Schema.Types.ObjectId, ref: "Website", required: true },
    operation: { type: String, enum: AI_OPERATIONS, required: true },
    /** `reserved` counts against the allowance while the request runs. */
    status: { type: String, enum: AI_USAGE_STATUSES, default: "reserved", required: true },
    /** Billing month in UTC, `YYYY-MM`, so monthly allowances are a single indexed lookup. */
    period: { type: String, required: true, match: /^\d{4}-\d{2}$/ },
    model: { type: String, maxlength: 100 },
    inputTokens: { type: Number, default: 0, min: 0 },
    outputTokens: { type: Number, default: 0, min: 0 },
    /** Estimated provider cost in millionths of a US dollar. */
    estimatedCostMicroUsd: { type: Number, default: 0, min: 0 },
    errorCode: { type: String, maxlength: 100 },
    completedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

aiUsageSchema.index({ websiteId: 1, period: 1, operation: 1, status: 1 });
aiUsageSchema.index({ userId: 1, createdAt: -1 });
aiUsageSchema.index({ period: 1, status: 1 });

export type AiUsageDoc = InferSchemaType<typeof aiUsageSchema>;

export const AiUsage: Model<AiUsageDoc> = models.AiUsage ?? model("AiUsage", aiUsageSchema);
