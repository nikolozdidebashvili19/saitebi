// No "server-only" import: this module is run by scripts/db-setup.ts and tests.
import { messagesFor } from "@/i18n/dictionaries";
import { CATEGORY_FEATURES } from "@/lib/site/catalog";
import { builtInTemplates } from "@/lib/site/templates";
import { Template } from "@/models/template";

/** By business and style; a test checks that every template has a name. */
type Names = Record<string, Record<string, { name: string; description: string }>>;

/**
 * Upserts the built-in templates. Design fields are owned by code and
 * overwritten; `isActive` is owned by admins and only set on first insert.
 * Designs that no longer exist stop being offered; websites made from them keep their own copy.
 */
export async function seedTemplates(): Promise<{ created: number; updated: number; retired: number }> {
  const ka: Names = messagesFor("ka").templateNames;
  const en: Names = messagesFor("en").templateNames;

  const templates = builtInTemplates();
  const result = await Template.bulkWrite(
    templates.map((t) => ({
      updateOne: {
        filter: { key: t.key },
        update: {
          $set: {
            category: t.category,
            name: { ka: ka[t.category][t.style].name, en: en[t.category][t.style].name },
            description: { ka: ka[t.category][t.style].description, en: en[t.category][t.style].description },
            structure: t.blueprint,
            supportedFeatures: CATEGORY_FEATURES[t.category].available,
            sortOrder: t.sortOrder,
          },
          $setOnInsert: { key: t.key, isActive: true },
        },
        upsert: true,
      },
    })),
  );
  const retired = await Template.updateMany({ key: { $nin: templates.map((t) => t.key) }, isActive: true }, { $set: { isActive: false } });
  return { created: result.upsertedCount, updated: result.modifiedCount, retired: retired.modifiedCount };
}
