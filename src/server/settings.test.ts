import { describe, expect, it } from "vitest";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/models/platform-settings";
import { setupTestDatabase } from "@/test/mongo";
import { getPlatformSettings } from "./settings";

setupTestDatabase();

describe("getPlatformSettings", () => {
  it("falls back to the documented defaults when nothing is stored", async () => {
    const settings = await getPlatformSettings();
    expect(settings.subscriptionPriceMinor).toBe(5000);
    expect(settings.aiLimits).toEqual({ generation: 1, edit: 40, major_edit: 5 });
  });

  it("uses values changed by an admin", async () => {
    await PlatformSettings.create({
      ...DEFAULT_PLATFORM_SETTINGS,
      key: "global",
      aiLimits: { ...DEFAULT_PLATFORM_SETTINGS.aiLimits, edit: 60 },
    });
    expect((await getPlatformSettings()).aiLimits.edit).toBe(60);
  });
});
