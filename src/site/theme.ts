import type { CSSProperties } from "react";
import type { Theme } from "@/lib/site/content-schema";
import { accentText } from "@/lib/site/contrast";
import { BODY_FONT_STACK, HEADING_FONT_STACK } from "./fonts";

const RADIUS: Record<Theme["radius"], string> = { none: "0px", sm: "4px", md: "10px", lg: "22px" };

/** Vertical section padding: [narrow screens, wide screens]. */
const SECTION_SPACE: Record<Theme["spacing"], [string, string]> = {
  compact: ["3.25rem", "5rem"],
  comfortable: ["4rem", "6.25rem"],
  spacious: ["4.75rem", "7.5rem"],
};

interface HeadingLook {
  weight: number;
  /** Width of the letters; Georgian words are long, so the largest faces are narrow. */
  stretch: string;
  tracking: string;
  leading: number;
  /** Widest average letter of a Georgian word, in em: long words are fitted to their space with it. */
  letter: number;
  /** Opening line of the page. */
  display: string;
  /** Section headings. */
  title: string;
}

const HEADING_LOOK: Record<Theme["fonts"]["heading"], HeadingLook> = {
  classic_serif: { weight: 500, stretch: "88%", tracking: "-0.015em", leading: 1.14, letter: 0.66, display: "clamp(2.5rem, 5.4vw, 4.75rem)", title: "clamp(1.9rem, 3.2vw, 2.9rem)" },
  soft_serif: { weight: 300, stretch: "75%", tracking: "-0.02em", leading: 1.08, letter: 0.58, display: "clamp(2.9rem, 7vw, 6rem)", title: "clamp(2.3rem, 4.6vw, 4rem)" },
  modern_sans: { weight: 500, stretch: "100%", tracking: "-0.035em", leading: 1.12, letter: 0.69, display: "clamp(2.25rem, 4.6vw, 4rem)", title: "clamp(1.75rem, 2.8vw, 2.5rem)" },
  friendly_sans: { weight: 600, stretch: "100%", tracking: "-0.025em", leading: 1.14, letter: 0.67, display: "clamp(2.25rem, 4.8vw, 4.25rem)", title: "clamp(1.75rem, 3vw, 2.6rem)" },
  condensed_sans: { weight: 700, stretch: "66%", tracking: "-0.01em", leading: 1.06, letter: 0.6, display: "clamp(2.9rem, 7vw, 6rem)", title: "clamp(2.25rem, 4.4vw, 3.75rem)" },
  // Capitals have nothing below the line and can sit closest.
  poster_sans: { weight: 900, stretch: "62.5%", tracking: "-0.01em", leading: 0.98, letter: 0.68, display: "clamp(3.1rem, min(7.5vw, 13svh), 6rem)", title: "clamp(2.5rem, 5.6vw, 5rem)" },
  heavy_sans: { weight: 850, stretch: "88%", tracking: "-0.035em", leading: 1.06, letter: 0.68, display: "clamp(2.5rem, 6vw, 5.5rem)", title: "clamp(2rem, 3.8vw, 3.25rem)" },
  heavy_serif: { weight: 900, stretch: "70%", tracking: "-0.015em", leading: 1.04, letter: 0.66, display: "clamp(2.75rem, 6.6vw, 6rem)", title: "clamp(2.2rem, 4.2vw, 3.75rem)" },
  light_sans: { weight: 300, stretch: "85%", tracking: "-0.035em", leading: 1.08, letter: 0.62, display: "clamp(2.8rem, 6.6vw, 6rem)", title: "clamp(2.1rem, 4.2vw, 3.75rem)" },
  caps_serif: { weight: 500, stretch: "75%", tracking: "0.01em", leading: 1.12, letter: 0.74, display: "clamp(2.4rem, 5.4vw, 5rem)", title: "clamp(1.8rem, 3.4vw, 3rem)" },
};

/** The theme as CSS custom properties on the site root; every section reads these. */
export function themeStyle(theme: Omit<Theme, "floatingActions">): CSSProperties {
  const look = HEADING_LOOK[theme.fonts.heading];
  const [spaceSm, spaceLg] = SECTION_SPACE[theme.spacing];
  return {
    "--site-bg": theme.colors.background,
    "--site-surface": theme.colors.surface,
    "--site-text": theme.colors.text,
    "--site-muted": theme.colors.mutedText,
    "--site-primary": theme.colors.primary,
    "--site-primary-text": theme.colors.primaryText,
    "--site-border": theme.colors.border,
    "--site-accent": theme.colors.accent ?? theme.colors.primary,
    "--site-accent-text": theme.colors.accent ? accentText(theme.colors) : theme.colors.primaryText,
    "--site-radius": RADIUS[theme.radius],
    "--site-space": `clamp(${spaceSm}, 9vw, ${spaceLg})`,
    "--site-heading-font": HEADING_FONT_STACK[theme.fonts.heading],
    "--site-body-font": BODY_FONT_STACK[theme.fonts.body],
    "--site-heading-weight": look.weight,
    "--site-heading-stretch": look.stretch,
    "--site-heading-tracking": look.tracking,
    "--site-heading-leading": look.leading,
    "--site-heading-letter": look.letter,
    "--site-display": look.display,
    "--site-title": look.title,
    colorScheme: theme.mode,
  } as CSSProperties;
}

/** Broad stripes with a scalloped lower edge, sized by the element's height. */
export const AWNING = {
  "--stripe": "clamp(1.6rem, 5cqw, 3.5rem)",
  background: "repeating-linear-gradient(90deg, var(--site-primary) 0 var(--stripe), var(--site-surface) var(--stripe) calc(var(--stripe) * 2))",
  mask: "linear-gradient(#000 0 0) top / 100% calc(100% - var(--stripe) / 2 + 1px) no-repeat, radial-gradient(circle at 50% 0, #000 calc(var(--stripe) / 2 - 0.5px), transparent calc(var(--stripe) / 2)) bottom left / var(--stripe) calc(var(--stripe) / 2) repeat-x",
} as CSSProperties;

/** Shapes of a photo cut at an angle and of the stripe along the cut, beside the words and above them. */
export const SLANT = {
  "--slant-photo": "polygon(30% 0, 100% 0, 100% 100%, 5% 100%)",
  "--slant-stripe": "polygon(25% 0, 30.2% 0, 5.2% 100%, 0 100%)",
  "--slant-photo-narrow": "polygon(0 0, 100% 0, 100% 70%, 0 92%)",
  "--slant-stripe-narrow": "polygon(0 91.5%, 100% 69.5%, 100% 78%, 0 100%)",
} as CSSProperties;

/** An eight-pointed star: two squares, one turned by 45°. */
export const OCTAGRAM: CSSProperties = {
  clipPath: `polygon(${Array.from({ length: 16 }, (_, i) => {
    const reach = i % 2 ? 41.42 : 50;
    const angle = (i * Math.PI) / 8;
    return `${(50 + reach * Math.sin(angle)).toFixed(2)}% ${(50 - reach * Math.cos(angle)).toFixed(2)}%`;
  }).join(", ")})`,
};

/** Five tall slots a photo is seen through. */
export const STRIPS: CSSProperties = {
  mask: `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="M0 90h175v830H0zM195 130h175v870H195zM390 0h175v850H390zM585 90h175v910H585zM780 0h220v770H780z"/></svg>')}") 0 0 / 100% 100% no-repeat`,
};

/** A shade between the two colors of a design, for the cards of a color chart. */
export const swatchColor = (i: number, count: number): string =>
  `color-mix(in oklab, var(--site-primary) ${Math.round(100 - (i / Math.max(count - 1, 1)) * 100)}%, var(--site-accent))`;

/** The look of a heading, for small previews drawn outside a website. */
export const HEADING_STYLE = {
  fontFamily: "var(--site-heading-font)",
  fontWeight: "var(--site-heading-weight)",
  fontStretch: "var(--site-heading-stretch)",
  letterSpacing: "var(--site-heading-tracking)",
  lineHeight: "calc(var(--site-heading-leading) + 0.04)",
} as CSSProperties;
