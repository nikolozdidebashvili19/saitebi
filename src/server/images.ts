import "server-only";
import sharp, { type Metadata } from "sharp";
import { ApiError } from "@/server/api";

/** Formats accepted after inspecting the bytes; the client's declared type is ignored. */
const ACCEPTED_FORMATS = new Set(["jpeg", "png", "webp", "heif"]);

/** Responsive sizes. Never upscaled: smaller images keep their own width. */
export const IMAGE_WIDTHS = [640, 1280, 1920] as const;

/** Guards against decompression bombs (a tiny file that expands to gigabytes). */
const MAX_INPUT_PIXELS = 40_000_000;
const MIN_SIDE = 64;

export interface ProcessedImage {
  width: number;
  height: number;
  variants: { width: number; data: Buffer }[];
}

/**
 * Validates an uploaded image by decoding it, applies EXIF orientation, strips
 * all metadata (GPS location included) and encodes WebP sizes.
 */
export async function processImage(input: Uint8Array): Promise<ProcessedImage> {
  let metadata: Metadata;
  try {
    metadata = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    throw new ApiError("validation_failed", { file: ["invalid_image"] });
  }
  if (!metadata.format || !ACCEPTED_FORMATS.has(metadata.format)) {
    throw new ApiError("validation_failed", { file: ["unsupported_format"] });
  }
  if (!metadata.width || !metadata.height || metadata.width * metadata.height > MAX_INPUT_PIXELS) {
    throw new ApiError("validation_failed", { file: ["image_too_large"] });
  }

  // `autoOrient` applies the camera rotation; output carries no metadata unless asked.
  const base = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" }).autoOrient();
  const oriented = await base.clone().toBuffer({ resolveWithObject: true }).catch(() => {
    throw new ApiError("validation_failed", { file: ["invalid_image"] });
  });
  const { width, height } = oriented.info;
  if (Math.min(width, height) < MIN_SIDE) {
    throw new ApiError("validation_failed", { file: ["image_too_small"] });
  }

  const targets = [...new Set(IMAGE_WIDTHS.map((w) => Math.min(w, width)))];
  const variants = await Promise.all(
    targets.map(async (w) => ({
      width: w,
      data: await sharp(oriented.data)
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 80, alphaQuality: 90 })
        .toBuffer(),
    })),
  );
  return { width, height, variants };
}
