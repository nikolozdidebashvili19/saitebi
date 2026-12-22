import { z } from "@/lib/zod";
import { AI_MODELS } from "@/lib/ai/pricing";
import { FEATURES } from "@/lib/domain";

/**
 * Whole-number settings an admin can change, with their limits. Shared by the
 * form and the server check. `path` is the place in the settings document.
 */
export const NUMBER_SETTINGS = {
  /** In tetri; the form shows lari. */
  subscriptionPriceMinor: { path: "subscriptionPriceMinor", min: 100, max: 100_000 },
  trialDays: { path: "trialDays", min: 0, max: 365 },
  gracePeriodDays: { path: "gracePeriodDays", min: 0, max: 60 },
  limitGeneration: { path: "aiLimits.generation", min: 0, max: 100 },
  limitEdit: { path: "aiLimits.edit", min: 0, max: 10_000 },
  limitMajorEdit: { path: "aiLimits.major_edit", min: 0, max: 1000 },
  aiMaxGenerationsPerUserPerDay: { path: "aiMaxGenerationsPerUserPerDay", min: 0, max: 100 },
  aiMaxRequestsPerUserPerMinute: { path: "aiMaxRequestsPerUserPerMinute", min: 1, max: 100 },
  aiMaxRequestsPerUserPerDay: { path: "aiMaxRequestsPerUserPerDay", min: 0, max: 10_000 },
  aiMaxConcurrentPerUser: { path: "aiMaxConcurrentPerUser", min: 1, max: 20 },
  aiMonthlySpendCapUsd: { path: "aiMonthlySpendCapUsd", min: 0, max: 100_000 },
  aiFreeSpendCapUsd: { path: "aiFreeSpendCapUsd", min: 0, max: 1000 },
  /** The editor's text box takes 2000 characters. */
  aiMaxInputChars: { path: "aiMaxInputChars", min: 100, max: 2000 },
  /** Longer answers would not finish within the time a request may take. */
  aiMaxOutputTokens: { path: "aiMaxOutputTokens", min: 4000, max: 20_000 },
  maxMediaPerWebsite: { path: "maxMediaPerWebsite", min: 1, max: 500 },
} as const;
export type NumberSetting = keyof typeof NUMBER_SETTINGS;
export const NUMBER_SETTING_KEYS = Object.keys(NUMBER_SETTINGS) as NumberSetting[];

export const AI_EFFORTS = ["low", "medium", "high"] as const;

const numbers = Object.fromEntries(
  NUMBER_SETTING_KEYS.map((key) => [key, z.number().int().min(NUMBER_SETTINGS[key].min).max(NUMBER_SETTINGS[key].max)]),
) as Record<NumberSetting, z.ZodNumber>;

export const adminSettingsSchema = z
  .strictObject({
    ...numbers,
    aiGenerationModel: z.enum(AI_MODELS),
    aiGenerationEffort: z.enum(AI_EFFORTS),
    disabledFeatures: z.array(z.enum(FEATURES)).max(FEATURES.length),
  })
  .partial();
export type AdminSettingsInput = z.infer<typeof adminSettingsSchema>;
export type AdminSettingKey = keyof AdminSettingsInput;
/** Every setting with its current value, as the form shows it. */
export type AdminSettingsValues = Required<AdminSettingsInput>;
