import type { MediaItem } from "@/server/media";
import type { Sketch } from "./site-sketch";

const GALLERY_ROLES: readonly string[] = ["interior", "product", "gallery", "other"];

/** The uploaded photos in the places they take on the website. */
export function sketchPhotos(media: MediaItem[]): Pick<Sketch, "coverUrl" | "logoUrl" | "photoUrls"> {
  const small = (item: MediaItem) => item.sources[0]?.url ?? item.url;
  const logo = media.find((m) => m.role === "logo");
  return {
    coverUrl: media.find((m) => m.role === "cover")?.url ?? null,
    logoUrl: logo ? small(logo) : null,
    photoUrls: media.filter((m) => GALLERY_ROLES.includes(m.role)).map(small),
  };
}
