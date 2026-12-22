import type { Locale } from "@/i18n/types";

/**
 * Amount in minor units as people write it in Georgia: 5000 → "50 ₾", 4950 → "49.50 ₾".
 * Written by hand because servers and browsers disagree on Georgian number formats.
 */
export function formatPrice(minor: number, currency: string, locale: Locale): string {
  const [whole, decimals] = (minor / 100).toFixed(minor % 100 === 0 ? 0 : 2).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, locale === "ka" ? "\u00a0" : ",");
  return `${grouped}${decimals ? `.${decimals}` : ""}\u00a0${currency === "GEL" ? "₾" : currency}`;
}

/** AI cost, stored in millionths of a dollar: 1234567 → "1.23 USD". */
export function formatUsd(micro: number, locale: Locale): string {
  return formatPrice(Math.round(micro / 10_000), "USD", locale);
}
