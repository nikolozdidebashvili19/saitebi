/**
 * Browser-side downscaling before upload. Phone photos are often 5–15 MB;
 * re-encoding at most 2560 px keeps uploads small and fast, also converts
 * formats the server cannot read (iPhone HEIC in Safari). The server still
 * validates and re-processes every file.
 */

const MAX_SIDE = 2560;
const SEND_AS_IS_BYTES = 1_500_000;
const PASSTHROUGH_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function prepareImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // The browser cannot decode it; let the server give the precise error.
    return file;
  }

  const longest = Math.max(bitmap.width, bitmap.height);
  if (PASSTHROUGH_TYPES.has(file.type) && file.size <= SEND_AS_IS_BYTES && longest <= MAX_SIDE) {
    bitmap.close();
    return file;
  }

  const scale = Math.min(1, MAX_SIDE / longest);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  return blob ?? file;
}
