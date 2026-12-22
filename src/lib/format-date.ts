import type { Messages } from "@/i18n/types";

const LOCALE_TAGS: Record<string, string> = { ka: "ka-GE", en: "en-GB" };

/** Formats an ISO date as e.g. "21 დეკ. 2026" / "21 Dec 2026". */
export function formatDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale] ?? "ka-GE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** The day and month as they follow "until": "12 იანვრამდე" / "12 January". */
export function untilDate(iso: string, t: Messages): string {
  const parts = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "numeric", timeZone: "Asia/Tbilisi" }).formatToParts(new Date(iso));
  const value = (type: "day" | "month") => Number(parts.find((p) => p.type === type)?.value);
  return `${value("day")} ${t.untilMonths[value("month") - 1]}`;
}

/** Formats an ISO date with the time, e.g. "21 დეკ. 2026, 23:05". */
export function formatDateTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(LOCALE_TAGS[locale] ?? "ka-GE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    // Same text on the server and in every browser.
    timeZone: "Asia/Tbilisi",
  }).format(new Date(iso));
}
