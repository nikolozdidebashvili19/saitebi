import "server-only";
import { z } from "zod";
import {
  NUMBER_SETTINGS,
  NUMBER_SETTING_KEYS,
  type AdminSettingKey,
  type AdminSettingsInput,
  type AdminSettingsValues,
  type NumberSetting,
} from "@/lib/admin-settings";
import type { BusinessType } from "@/lib/domain";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/models/platform-settings";
import { Template } from "@/models/template";
import type { SessionUser } from "@/server/access";
import { ApiError } from "@/server/api";
import { getPlatformSettings } from "@/server/settings";
import { toObjectId } from "@/server/websites";
import { audited } from "./audit";

const pathOf = (key: AdminSettingKey) => (key in NUMBER_SETTINGS ? NUMBER_SETTINGS[key as NumberSetting].path : key);

export async function getAdminSettings(): Promise<AdminSettingsValues> {
  const settings = await getPlatformSettings();
  const read = (key: NumberSetting) =>
    pathOf(key).split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], settings) as number;
  return {
    ...(Object.fromEntries(NUMBER_SETTING_KEYS.map((key) => [key, read(key)])) as Record<NumberSetting, number>),
    aiGenerationModel: settings.aiGenerationModel as AdminSettingsValues["aiGenerationModel"],
    aiGenerationEffort: settings.aiGenerationEffort,
    disabledFeatures: settings.disabledFeatures,
  };
}

const asText = (value: unknown) => (Array.isArray(value) ? [...new Set(value)].sort().join(", ") : String(value));

/** Saves only the settings that really change. They apply from the next request on. */
export async function changeSettings(admin: SessionUser, input: AdminSettingsInput): Promise<void> {
  const current = await getAdminSettings();
  const changed = (Object.keys(input) as AdminSettingKey[]).filter((key) => asText(input[key]) !== asText(current[key]));
  if (!changed.length) return;

  const changes = changed.map((field) => ({ field, from: asText(current[field]), to: asText(input[field]) }));
  await audited(admin, { action: "settings_changed", changes }, async () => {
    await PlatformSettings.updateOne({ key: "global" }, { $setOnInsert: { ...DEFAULT_PLATFORM_SETTINGS } }, { upsert: true });
    await PlatformSettings.updateOne(
      { key: "global" },
      { $set: Object.fromEntries(changed.map((key) => [pathOf(key), input[key]])) },
      { runValidators: true },
    );
  });
}

export interface AdminTemplate {
  id: string;
  name: { ka: string; en: string };
  category: BusinessType;
  isActive: boolean;
}

export async function listAllTemplates(): Promise<AdminTemplate[]> {
  const templates = await Template.find({}, { name: 1, category: 1, isActive: 1 }).sort({ category: 1, sortOrder: 1 }).lean();
  return templates.map((t) => ({ id: String(t._id), name: { ka: t.name.ka, en: t.name.en }, category: t.category, isActive: t.isActive }));
}

export const templateChangeSchema = z.strictObject({ isActive: z.boolean() });

/** Offers a design to owners, or stops offering it. Finished websites keep theirs. */
export async function changeTemplate(admin: SessionUser, id: string, { isActive }: z.infer<typeof templateChangeSchema>): Promise<void> {
  const _id = toObjectId(id);
  const template = await Template.findById(_id, { key: 1, category: 1, isActive: 1 }).lean();
  if (!template) throw new ApiError("not_found");
  if (template.isActive === isActive) return;
  // Without any design, owners of this kind of business could not finish the setup.
  if (!isActive && !(await Template.exists({ _id: { $ne: _id }, category: template.category, isActive: true }))) {
    throw new ApiError("conflict", { reason: "last_template" });
  }
  await audited(admin, { action: isActive ? "template_enabled" : "template_disabled", targetId: _id, targetLabel: template.key }, () =>
    Template.updateOne({ _id }, { $set: { isActive } }),
  );
}
