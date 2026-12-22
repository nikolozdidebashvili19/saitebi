import {
  Cormorant_Garamond,
  Google_Sans,
  Inter,
  Manrope,
  Noto_Sans_Georgian,
  Noto_Serif_Georgian,
  Oswald,
  Playfair_Display,
} from "next/font/google";
import type { Theme } from "@/lib/site/content-schema";

/**
 * Fonts available to generated sites. Each pairing puts a Latin display font
 * first and a Georgian-capable font after it, so Georgian letters always
 * render in a matching face. Not preloaded: browsers fetch only the faces a
 * page actually uses. Options must be literal objects (a Next.js font loader rule).
 */
const playfair = Playfair_Display({ display: "swap", preload: false, subsets: ["latin"], variable: "--site-font-playfair" });
const cormorant = Cormorant_Garamond({ display: "swap", preload: false, subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--site-font-cormorant" });
const manrope = Manrope({ display: "swap", preload: false, subsets: ["latin"], variable: "--site-font-manrope" });
const oswald = Oswald({ display: "swap", preload: false, subsets: ["latin"], variable: "--site-font-oswald" });
const inter = Inter({ display: "swap", preload: false, subsets: ["latin"], variable: "--site-font-inter" });
// No fallback metric adjustment: Next.js has no metrics for Google Sans and would warn on every build.
const googleSans = Google_Sans({ display: "swap", preload: false, adjustFontFallback: false, subsets: ["latin", "georgian"], variable: "--site-font-google-sans" });
const notoSansKa = Noto_Sans_Georgian({ display: "swap", preload: false, subsets: ["georgian", "latin"], axes: ["wdth"], variable: "--site-font-noto-sans-ka" });
const notoSerifKa = Noto_Serif_Georgian({ display: "swap", preload: false, subsets: ["georgian", "latin"], axes: ["wdth"], variable: "--site-font-noto-serif-ka" });

/** Class names that define every site font variable; put on the site root. */
export const SITE_FONT_VARIABLES = [playfair, cormorant, manrope, oswald, inter, googleSans, notoSansKa, notoSerifKa]
  .map((f) => f.variable)
  .join(" ");

export const HEADING_FONT_STACK: Record<Theme["fonts"]["heading"], string> = {
  classic_serif: "var(--site-font-playfair), var(--site-font-noto-serif-ka), Georgia, serif",
  soft_serif: "var(--site-font-cormorant), var(--site-font-noto-serif-ka), Georgia, serif",
  modern_sans: "var(--site-font-manrope), var(--site-font-noto-sans-ka), system-ui, sans-serif",
  friendly_sans: "var(--site-font-google-sans), system-ui, sans-serif",
  condensed_sans: "var(--site-font-oswald), var(--site-font-noto-sans-ka), system-ui, sans-serif",
};

export const BODY_FONT_STACK: Record<Theme["fonts"]["body"], string> = {
  sans: "var(--site-font-inter), var(--site-font-noto-sans-ka), system-ui, sans-serif",
  serif: "var(--site-font-noto-serif-ka), Georgia, serif",
  friendly_sans: "var(--site-font-google-sans), system-ui, sans-serif",
};
