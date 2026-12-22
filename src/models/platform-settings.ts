import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { FEATURES, type Feature } from "@/lib/domain";

export interface PlatformSettingsValues {
  subscriptionPriceMinor: number;
  currency: string;
  trialDays: number;
  gracePeriodDays: number;
  aiLimits: { generation: number; edit: number; major_edit: number };
  /** Claude model and effort used for website generation. */
  aiGenerationModel: string;
  aiGenerationEffort: "low" | "medium" | "high";
  /** Generations one account may start per 24 hours, across all its websites. */
  aiMaxGenerationsPerUserPerDay: number;
  aiMaxConcurrentPerUser: number;
  /** AI requests of any kind per account, failed ones included. */
  aiMaxRequestsPerUserPerMinute: number;
  aiMaxRequestsPerUserPerDay: number;
  aiMaxInputChars: number;
  aiMaxOutputTokens: number;
  aiMonthlySpendCapUsd: number;
  /** AI cost per account and month on websites that have no subscription. */
  aiFreeSpendCapUsd: number;
  maxMediaPerWebsite: number;
  maxUploadBytes: number;
  disabledFeatures: Feature[];
}

/** Defaults from PRODUCT.md. Admins change the stored values; code never hardcodes these elsewhere. */
export const DEFAULT_PLATFORM_SETTINGS: Readonly<PlatformSettingsValues> = {
  subscriptionPriceMinor: 5000, // 50 GEL
  currency: "GEL",
  trialDays: 30,
  gracePeriodDays: 7,
  aiLimits: { generation: 1, edit: 40, major_edit: 5 },
  aiGenerationModel: "claude-opus-5-5",
  aiGenerationEffort: "medium",
  aiMaxGenerationsPerUserPerDay: 3,
  aiMaxConcurrentPerUser: 2,
  aiMaxRequestsPerUserPerMinute: 6,
  aiMaxRequestsPerUserPerDay: 60,
  aiMaxInputChars: 2000,
  // Includes the model's thinking, so it must leave room beyond the visible output.
  aiMaxOutputTokens: 16000,
  aiMonthlySpendCapUsd: 200,
  // Covers building one website with its full monthly allowance.
  aiFreeSpendCapUsd: 5,
  maxMediaPerWebsite: 60,
  // Serverless hosts cap request bodies (Vercel: 4.5 MB); the browser downsizes photos before upload.
  maxUploadBytes: 4 * 1024 * 1024,
  disabledFeatures: [],
};

const platformSettingsSchema = new Schema(
  {
    /** Singleton row. */
    key: { type: String, required: true, default: "global" },
    subscriptionPriceMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, maxlength: 3 },
    trialDays: { type: Number, required: true, min: 0, max: 365 },
    gracePeriodDays: { type: Number, required: true, min: 0, max: 60 },
    aiLimits: {
      generation: { type: Number, required: true, min: 0 },
      edit: { type: Number, required: true, min: 0 },
      major_edit: { type: Number, required: true, min: 0 },
    },
    aiGenerationModel: { type: String, required: true, maxlength: 100 },
    aiGenerationEffort: { type: String, enum: ["low", "medium", "high"], required: true },
    aiMaxGenerationsPerUserPerDay: { type: Number, required: true, min: 0 },
    aiMaxConcurrentPerUser: { type: Number, required: true, min: 1 },
    aiMaxRequestsPerUserPerMinute: { type: Number, required: true, min: 1, default: DEFAULT_PLATFORM_SETTINGS.aiMaxRequestsPerUserPerMinute },
    aiMaxRequestsPerUserPerDay: { type: Number, required: true, min: 0, default: DEFAULT_PLATFORM_SETTINGS.aiMaxRequestsPerUserPerDay },
    aiMaxInputChars: { type: Number, required: true, min: 100 },
    aiMaxOutputTokens: { type: Number, required: true, min: 256 },
    aiMonthlySpendCapUsd: { type: Number, required: true, min: 0 },
    aiFreeSpendCapUsd: { type: Number, required: true, min: 0, default: DEFAULT_PLATFORM_SETTINGS.aiFreeSpendCapUsd },
    maxMediaPerWebsite: { type: Number, required: true, min: 1 },
    maxUploadBytes: { type: Number, required: true, min: 1024 },
    disabledFeatures: { type: [{ type: String, enum: FEATURES }], default: [] },
  },
  { timestamps: true },
);

platformSettingsSchema.index({ key: 1 }, { unique: true });

export type PlatformSettingsDoc = InferSchemaType<typeof platformSettingsSchema>;

export const PlatformSettings: Model<PlatformSettingsDoc> =
  models.PlatformSettings ?? model("PlatformSettings", platformSettingsSchema);
