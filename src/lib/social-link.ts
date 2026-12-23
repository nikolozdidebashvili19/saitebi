import type { SOCIAL_PLATFORMS } from "@/lib/validation/website";

const PROFILE_URL = { instagram: "https://instagram.com/", facebook: "https://facebook.com/", tiktok: "https://www.tiktok.com/@" };

/** The full address of a page typed as a name, "@name", "instagram.com/name" or a link. */
export function socialUrl(platform: (typeof SOCIAL_PLATFORMS)[number], typed: string): string {
  const value = typed.trim();
  if (!value || /^https?:\/\//i.test(value)) return value;
  const name = value.replace(/^@/, "");
  if (platform !== "website" && /^[\w.-]+$/.test(name)) return PROFILE_URL[platform] + name;
  return `https://${value}`;
}
