import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import type { MediaRole } from "@/lib/domain";
import { prepareImage } from "@/lib/prepare-image";
import type { ApiErrorBody } from "@/server/api";
import type { MediaItem } from "@/server/media";

export const PHOTO_TYPES = "image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif";

function uploadError(name: string, body: ApiErrorBody | null, errors: Messages["wizard"]["photos"]["errors"]): string {
  const code = body?.error.code;
  const details = body?.error.details as { file?: string[]; reason?: string; limit?: number } | undefined;
  const reason = details?.file?.[0] ?? (code === "conflict" ? details?.reason : code);
  if (reason === "media_limit") return format(errors.media_limit, { limit: String(details?.limit ?? "") });
  const known = reason && reason in errors ? errors[reason as keyof typeof errors] : errors.generic;
  return format(known, { name });
}

/** Shrinks and uploads one photo; returns the stored photo, or a message for the owner. */
export async function uploadPhoto(
  websiteId: string,
  role: MediaRole,
  file: File,
  maxUploadBytes: number,
  t: Messages,
): Promise<{ item: MediaItem } | { error: string }> {
  const { errors } = t.wizard.photos;
  const prepared = await prepareImage(file);
  if (prepared.size > maxUploadBytes) return { error: format(errors.payload_too_large, { name: file.name }) };
  const form = new FormData();
  form.append("role", role);
  form.append("file", prepared, file.name);
  const res = await fetch(`/api/websites/${websiteId}/media`, { method: "POST", body: form }).catch(() => null);
  const body = res ? await res.json().catch(() => null) : null;
  return res?.ok ? { item: (body as { data: MediaItem }).data } : { error: uploadError(file.name, body, errors) };
}
