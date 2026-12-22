import { z } from "@/lib/zod";
import { MEDIA_ROLES } from "@/lib/domain";
import { optionalText } from "./details";
import { objectIdSchema } from "./website";

/** Roles that hold a single image; uploading a new one replaces the old. */
export const SINGLE_IMAGE_ROLES = ["logo", "cover"] as const;

export const mediaRoleSchema = z.enum(MEDIA_ROLES);

export const updateMediaSchema = z
  .object({ role: mediaRoleSchema, alt: optionalText(300) })
  .partial();

export const reorderMediaSchema = z.object({
  role: mediaRoleSchema,
  ids: z.array(objectIdSchema).min(1).max(100),
});
