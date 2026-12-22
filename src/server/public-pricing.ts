import "server-only";
import { unstable_cache } from "next/cache";
import { DEFAULT_PLATFORM_SETTINGS } from "@/models/platform-settings";
import { connectDb } from "./db";
import { getPlatformSettings } from "./settings";

export interface PublicPricing {
  priceMinor: number;
  currency: string;
  monthlyEdits: number;
}

/** Cleared when an admin changes the settings. */
export const PUBLIC_PRICING_TAG = "public-pricing";
const DB_WAIT_MS = 2000;

const loadPricing = unstable_cache(
  async (): Promise<PublicPricing> => {
    await connectDb();
    const settings = await getPlatformSettings();
    return { priceMinor: settings.subscriptionPriceMinor, currency: settings.currency, monthlyEdits: settings.aiLimits.edit };
  },
  ["public-pricing"],
  { revalidate: 300, tags: [PUBLIC_PRICING_TAG] },
);

/**
 * Price and limits for the public landing page, at most five minutes old.
 * The page must open even when the database does not answer, so it then shows
 * the documented defaults. Never use this to bill or to enforce limits.
 */
export async function getPublicPricing(): Promise<PublicPricing> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Timed out reading platform settings")), DB_WAIT_MS);
    });
    return await Promise.race([loadPricing(), timeout]);
  } catch (error) {
    console.error("Landing page is showing default pricing:", error);
    return {
      priceMinor: DEFAULT_PLATFORM_SETTINGS.subscriptionPriceMinor,
      currency: DEFAULT_PLATFORM_SETTINGS.currency,
      monthlyEdits: DEFAULT_PLATFORM_SETTINGS.aiLimits.edit,
    };
  } finally {
    clearTimeout(timer);
  }
}
