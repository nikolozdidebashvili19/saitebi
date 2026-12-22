import "server-only";
import {
  DEFAULT_PLATFORM_SETTINGS as DEFAULTS,
  PlatformSettings,
  type PlatformSettingsValues,
} from "@/models/platform-settings";

/**
 * Current platform settings. Falls back to the documented defaults when the
 * settings row (or a field in it) is missing, so limits are always enforced.
 */
export async function getPlatformSettings(): Promise<PlatformSettingsValues> {
  const stored = await PlatformSettings.findOne({ key: "global" }).lean();
  return {
    subscriptionPriceMinor: stored?.subscriptionPriceMinor ?? DEFAULTS.subscriptionPriceMinor,
    currency: stored?.currency ?? DEFAULTS.currency,
    trialDays: stored?.trialDays ?? DEFAULTS.trialDays,
    gracePeriodDays: stored?.gracePeriodDays ?? DEFAULTS.gracePeriodDays,
    aiLimits: {
      generation: stored?.aiLimits?.generation ?? DEFAULTS.aiLimits.generation,
      edit: stored?.aiLimits?.edit ?? DEFAULTS.aiLimits.edit,
      major_edit: stored?.aiLimits?.major_edit ?? DEFAULTS.aiLimits.major_edit,
    },
    aiGenerationModel: stored?.aiGenerationModel ?? DEFAULTS.aiGenerationModel,
    aiGenerationEffort: stored?.aiGenerationEffort ?? DEFAULTS.aiGenerationEffort,
    aiMaxGenerationsPerUserPerDay: stored?.aiMaxGenerationsPerUserPerDay ?? DEFAULTS.aiMaxGenerationsPerUserPerDay,
    aiMaxConcurrentPerUser: stored?.aiMaxConcurrentPerUser ?? DEFAULTS.aiMaxConcurrentPerUser,
    aiMaxRequestsPerUserPerMinute: stored?.aiMaxRequestsPerUserPerMinute ?? DEFAULTS.aiMaxRequestsPerUserPerMinute,
    aiMaxRequestsPerUserPerDay: stored?.aiMaxRequestsPerUserPerDay ?? DEFAULTS.aiMaxRequestsPerUserPerDay,
    aiMaxInputChars: stored?.aiMaxInputChars ?? DEFAULTS.aiMaxInputChars,
    aiMaxOutputTokens: stored?.aiMaxOutputTokens ?? DEFAULTS.aiMaxOutputTokens,
    aiMonthlySpendCapUsd: stored?.aiMonthlySpendCapUsd ?? DEFAULTS.aiMonthlySpendCapUsd,
    aiFreeSpendCapUsd: stored?.aiFreeSpendCapUsd ?? DEFAULTS.aiFreeSpendCapUsd,
    maxMediaPerWebsite: stored?.maxMediaPerWebsite ?? DEFAULTS.maxMediaPerWebsite,
    maxUploadBytes: stored?.maxUploadBytes ?? DEFAULTS.maxUploadBytes,
    disabledFeatures: [...(stored?.disabledFeatures ?? DEFAULTS.disabledFeatures)],
  };
}
