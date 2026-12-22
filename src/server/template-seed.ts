// No "server-only" import: this module is run by scripts/db-setup.ts and tests.
import { messagesFor } from "@/i18n/dictionaries";
import { CATEGORY_FEATURES } from "@/lib/site/catalog";
import { builtInTemplates } from "@/lib/site/templates";
import { Template } from "@/models/template";

/**
 * Upserts the built-in templates. Design fields are owned by code and
 * overwritten; `isActive` is owned by admins and only set on first insert.
 */
export async function seedTemplates(): Promise<{ created: number; updated: number }> {
  const ka = messagesFor("ka").templateStyles;
  const en = messagesFor("en").templateStyles;

  const result = await Template.bulkWrite(
    builtInTemplates().map((t) => ({
      updateOne: {
        filter: { key: t.key },
        update: {
          $set: {
            category: t.category,
            name: { ka: ka[t.style].name, en: en[t.style].name },
            description: { ka: ka[t.style].description, en: en[t.style].description },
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
  return { created: result.upsertedCount, updated: result.modifiedCount };
}
