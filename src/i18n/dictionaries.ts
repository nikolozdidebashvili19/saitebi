import { en } from "./messages/en";
import { ka } from "./messages/ka";
import { DEFAULT_LOCALE, isLocale, type Locale, type Messages } from "./types";

const dictionaries: Record<Locale, Messages> = { ka, en };

/** Dictionary for a locale; unknown values fall back to Georgian. */
export function messagesFor(locale: string | null | undefined): Messages {
  return dictionaries[isLocale(locale ?? undefined) ? (locale as Locale) : DEFAULT_LOCALE];
}
