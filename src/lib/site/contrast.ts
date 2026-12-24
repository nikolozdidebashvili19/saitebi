import type { Theme } from "./content-schema";

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG 2 contrast ratio between two `#rrggbb` colors (1–21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG AA for normal text. */
export const MIN_TEXT_CONTRAST = 4.5;

/** The text on the second color: whichever of the page's two colors reads better on it. */
export function accentText({ text, background, accent }: Theme["colors"]): string {
  return !accent || contrastRatio(text, accent) >= contrastRatio(background, accent) ? text : background;
}

/** Color pairs that carry text, with their contrast; used to reject unreadable themes. */
export function themeContrastIssues(colors: Theme["colors"]): string[] {
  const pairs: [string, string, string][] = [
    ["text/background", colors.text, colors.background],
    ["text/surface", colors.text, colors.surface],
    ["mutedText/background", colors.mutedText, colors.background],
    ["mutedText/surface", colors.mutedText, colors.surface],
    ["primaryText/primary", colors.primaryText, colors.primary],
    ...(colors.accent ? [["text/accent", accentText(colors), colors.accent] as [string, string, string]] : []),
  ];
  return pairs
    .filter(([, fg, bg]) => contrastRatio(fg, bg) < MIN_TEXT_CONTRAST)
    .map(([name, fg, bg]) => `${name} ${contrastRatio(fg, bg).toFixed(2)}`);
}
