import { ApiError, jsonOk, parseWith, route } from "@/server/api";
import { requireUser } from "@/server/session";
import { mediaRoleSchema } from "@/lib/validation/media";
import { listMedia, uploadMedia } from "@/server/media";
import { getPlatformSettings } from "@/server/settings";

type Context = { params: Promise<{ id: string }> };

/** Room for multipart boundaries and the role field on top of the file itself. */
const MULTIPART_OVERHEAD = 64 * 1024;

export const GET = route(async (_request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;
  return jsonOk(await listMedia(user.id, id));
});

/** Multipart upload: `file` (image) and `role`. */
export const POST = route(async (request: Request, { params }: Context) => {
  const user = await requireUser();
  const { id } = await params;

  // Reject oversized bodies before reading them into memory.
  const { maxUploadBytes } = await getPlatformSettings();
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (!declared || declared > maxUploadBytes + MULTIPART_OVERHEAD) throw new ApiError("payload_too_large");

  const form = await request.formData().catch(() => {
    throw new ApiError("bad_request");
  });
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    throw new ApiError("validation_failed", { file: ["required"] });
  }
  const role = parseWith(mediaRoleSchema, form.get("role"));
  const bytes = new Uint8Array(await file.arrayBuffer());
  return jsonOk(await uploadMedia(user.id, id, { bytes, role }), { status: 201 });
});
