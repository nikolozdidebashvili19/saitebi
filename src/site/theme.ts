import type { CSSProperties } from "react";
import type { Theme } from "@/lib/site/content-schema";
import { BODY_FONT_STACK, HEADING_FONT_STACK } from "./fonts";

const RADIUS: Record<Theme["radius"], string> = { none: "0px", sm: "4px", md: "10px", lg: "18px" };

/** Vertical section padding: [narrow screens, wide screens]. */
const SECTION_SPACE: Record<Theme["spacing"], [string, string]> = {
  compact: ["3rem", "4.5rem"],
  comfortable: ["4rem", "6.5rem"],
  spacious: ["5rem", "8.5rem"],
};

/** The theme as CSS custom properties on the site root; every section reads these. */
export function themeStyle(theme: Omit<Theme, "floatingActions">): CSSProperties {
  const [spaceSm, spaceLg] = SECTION_SPACE[theme.spacing];
  return {
    "--site-bg": theme.colors.background,
    "--site-surface": theme.colors.surface,
    "--site-text": theme.colors.text,
    "--site-muted": theme.colors.mutedText,
    "--site-primary": theme.colors.primary,
    "--site-primary-text": theme.colors.primaryText,
    "--site-border": theme.colors.border,
    "--site-radius": RADIUS[theme.radius],
    "--site-space": `clamp(${spaceSm}, 8vw, ${spaceLg})`,
    "--site-heading-font": HEADING_FONT_STACK[theme.fonts.heading],
    "--site-body-font": BODY_FONT_STACK[theme.fonts.body],
    // Narrow Georgian letters to match the condensed Latin face.
    "--site-heading-stretch": theme.fonts.heading === "condensed_sans" ? "80%" : "100%",
    colorScheme: theme.mode,
  } as CSSProperties;
}
