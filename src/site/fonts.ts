import { Google_Sans, Noto_Sans_Georgian, Noto_Serif_Georgian } from "next/font/google";
import type { Theme } from "@/lib/site/content-schema";

/**
 * Fonts available to generated sites. Only faces drawn with Georgian letters, so both
 * languages share one voice; the looks in theme.ts come from their weights and widths.
 * Not preloaded: browsers fetch only the faces a page actually uses. Options must be
 * literal objects (a Next.js font loader rule).
 */
// No fallback metric adjustment: Next.js has no metrics for Google Sans and would warn on every build.
const googleSans = Google_Sans({ display: "swap", preload: false, adjustFontFallback: false, subsets: ["latin", "georgian"], variable: "--site-font-google-sans" });
const notoSansKa = Noto_Sans_Georgian({ display: "swap", preload: false, subsets: ["georgian", "latin"], axes: ["wdth"], variable: "--site-font-noto-sans-ka" });
const notoSerifKa = Noto_Serif_Georgian({ display: "swap", preload: false, subsets: ["georgian", "latin"], axes: ["wdth"], variable: "--site-font-noto-serif-ka" });

/** Class names that define every site font variable; put on the site root. */
export const SITE_FONT_VARIABLES = [googleSans, notoSansKa, notoSerifKa].map((f) => f.variable).join(" ");

const SANS = "var(--site-font-noto-sans-ka), system-ui, sans-serif";
const SERIF = "var(--site-font-noto-serif-ka), Georgia, serif";
const FRIENDLY = "var(--site-font-google-sans), system-ui, sans-serif";

export const HEADING_FONT_STACK: Record<Theme["fonts"]["heading"], string> = {
  classic_serif: SERIF,
  soft_serif: SERIF,
  modern_sans: SANS,
  friendly_sans: FRIENDLY,
  condensed_sans: SANS,
  poster_sans: SANS,
  heavy_sans: SANS,
  heavy_serif: SERIF,
  light_sans: SANS,
  caps_serif: SERIF,
  caps_sans: SANS,
  thin_serif: SERIF,
  book_serif: SERIF,
};

export const BODY_FONT_STACK: Record<Theme["fonts"]["body"], string> = { sans: SANS, serif: SERIF, friendly_sans: FRIENDLY };
