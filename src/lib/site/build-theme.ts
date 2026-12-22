import type { Theme } from "./content-schema";
import { themeContrastIssues } from "./contrast";

type BaseTheme = Omit<Theme, "floatingActions">;

/** What the owner can ask for in the design step. */
export interface ThemeWishes {
  colors?: string[];
  fontStyle?: string | null;
  theme?: "light" | "dark" | null;
}

const LIGHT_BASE = { background: "#FFFFFF", surface: "#F6F6F4", text: "#16161A", mutedText: "#55555E", border: "#E4E4E0" };
const DARK_BASE = { background: "#111111", surface: "#1B1B1B", text: "#F5F5F5", mutedText: "#A8A8A8", border: "#2C2C2C" };

const FONT_BY_PREFERENCE: Record<string, Theme["fonts"]["heading"]> = {
  classic: "classic_serif",
  modern: "modern_sans",
  friendly: "friendly_sans",
};

function readableTextOn(background: string): string {
  const n = Number.parseInt(background.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  // Perceived brightness; dark text on light colors, white on dark ones.
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#111111" : "#FFFFFF";
}

/** Template theme adjusted by the owner's preferences, falling back to the template if unreadable. */
export function buildTheme(base: BaseTheme, prefs: ThemeWishes): BaseTheme {
  let colors = { ...base.colors };
  let mode = base.mode;

  if (prefs.theme && prefs.theme !== base.mode) {
    mode = prefs.theme;
    colors = { ...colors, ...(mode === "dark" ? DARK_BASE : LIGHT_BASE) };
  }
  const brand = prefs.colors?.[0];
  if (brand) colors = { ...colors, primary: brand.toUpperCase(), primaryText: readableTextOn(brand) };

  if (themeContrastIssues(colors).length > 0) {
    // The owner's choices would make text unreadable; keep the tested template palette.
    colors = { ...base.colors };
    mode = base.mode;
  }

  const heading = (prefs.fontStyle && FONT_BY_PREFERENCE[prefs.fontStyle]) || base.fonts.heading;
  return { ...base, mode, colors, fonts: { ...base.fonts, heading } };
}
