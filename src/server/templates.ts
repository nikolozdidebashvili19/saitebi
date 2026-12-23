import "server-only";
import { Types } from "mongoose";
import type { BusinessType } from "@/lib/domain";
import { templateBlueprintSchema, type TemplateBlueprint } from "@/lib/site/templates";
import { Template } from "@/models/template";
import { ApiError } from "@/server/api";

export interface TemplateSummary {
  id: string;
  key: string;
  name: { ka: string; en: string };
  description: { ka: string; en: string };
  /** Enough of the design to draw a swatch preview in the wizard. */
  theme: TemplateBlueprint["theme"];
  /** Layout of each section type. */
  variants: TemplateBlueprint["variants"];
}

/** Active templates for a business category, in display order. */
export async function listTemplates(category: BusinessType): Promise<TemplateSummary[]> {
  const templates = await Template.find({ category, isActive: true }).sort({ sortOrder: 1 }).lean();
  return templates.flatMap((t) => {
    // Stored blueprints are re-validated; an outdated or corrupted one is skipped, not served.
    const parsed = templateBlueprintSchema.safeParse(t.structure);
    if (!parsed.success) {
      console.error(`Template ${t.key} has an invalid blueprint`, parsed.error.issues);
      return [];
    }
    return [
      {
        id: String(t._id),
        key: t.key,
        name: { ka: t.name.ka, en: t.name.en },
        description: { ka: t.description.ka, en: t.description.en },
        theme: parsed.data.theme,
        variants: parsed.data.variants,
      },
    ];
  });
}

/** The validated blueprint of an active template in the given category. */
export async function getTemplateBlueprint(
  templateId: string,
  category: BusinessType,
): Promise<TemplateBlueprint> {
  if (!Types.ObjectId.isValid(templateId)) throw new ApiError("not_found");
  const template = await Template.findOne({
    _id: new Types.ObjectId(templateId),
    category,
    isActive: true,
  }).lean();
  if (!template) throw new ApiError("not_found");
  const parsed = templateBlueprintSchema.safeParse(template.structure);
  if (!parsed.success) throw new ApiError("internal_error");
  return parsed.data;
}
