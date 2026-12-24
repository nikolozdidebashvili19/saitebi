import { formatPrice as formatAmount } from "@/lib/format-price";
import type { Messages } from "@/i18n/types";
import type { BusinessType, SiteLocale } from "@/lib/domain";
import type { Action, LocalizedText, Theme, WebsiteContent } from "@/lib/site/content-schema";
import type { BusinessInfoInput } from "@/lib/validation/website";

/** An uploaded image as the renderer needs it. */
export interface SiteImage {
  sources: { width: number; url: string }[];
  width: number | null;
  height: number | null;
  alt: string | null;
}

/** Everything a section needs to render, passed down explicitly. */
export interface RenderContext {
  websiteId: string;
  businessName: string;
  businessType: BusinessType;
  content: WebsiteContent;
  info: BusinessInfoInput;
  media: Record<string, SiteImage>;
  /** Language being shown; `primary` is the fallback for untranslated text. */
  locale: SiteLocale;
  primary: SiteLocale;
  /** Address of each language on a published site, for the language switch. */
  languages?: { locale: SiteLocale; href: string }[];
  /** `preview` and `editor` disable forms; `published` sends them. */
  mode: "preview" | "editor" | "published";
  t: Messages;
}

/** Text in the shown language, else the site's main language, else any. */
export function text(ctx: RenderContext, value: LocalizedText | undefined | null): string {
  if (!value) return "";
  return value[ctx.locale] ?? value[ctx.primary] ?? Object.values(value).find(Boolean) ?? "";
}

const CAPITALS: Theme["fonts"]["heading"][] = ["poster_sans", "caps_serif", "caps_sans"];

/**
 * A headline as the theme writes it. Some faces are set in capitals, which in Georgian are
 * Mtavruli, the letters of shop signs. CSS `text-transform` leaves Georgian as it is, so the text itself changes.
 */
export function headline(theme: Pick<Theme, "fonts">, value: string): string {
  return CAPITALS.includes(theme.fonts.heading) ? value.toUpperCase() : value;
}

/** Text of a heading, in capitals when the theme asks for them. */
export function headingText(ctx: RenderContext, value: LocalizedText | undefined | null): string {
  return headline(ctx.content.theme, text(ctx, value));
}

/** Digits of a phone number with a leading country code, for tel: and wa.me links. */
export function phoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  // Georgian mobile numbers are often written without the 995 country code.
  return digits.length === 9 && digits.startsWith("5") ? `995${digits}` : digits;
}

/** Where a button goes. Phone, WhatsApp and email come from the business info, never from content. */
export function actionHref(ctx: RenderContext, action: Action): string | null {
  switch (action.kind) {
    case "section":
      return `#${action.target}`;
    case "phone":
      return ctx.info.phone ? `tel:+${phoneDigits(ctx.info.phone)}` : null;
    case "whatsapp":
      return ctx.info.phone ? `https://wa.me/${phoneDigits(ctx.info.phone)}` : null;
    case "email":
      return ctx.info.email ? `mailto:${ctx.info.email}` : null;
    case "url":
      return action.href;
  }
}

const NUMBER_LOCALE: Record<SiteLocale, string> = { ka: "ka-GE", en: "en-GB" };

export function formatPrice(ctx: RenderContext, price: { amount: number; from?: boolean } | undefined): string {
  if (!price) return "";
  const value = formatAmount(Math.round(price.amount * 100), "GEL", ctx.locale);
  return price.from ? ctx.t.site.priceFrom.replace("{price}", value) : value;
}

export function formatDate(ctx: RenderContext, isoDate: string): string {
  return new Intl.DateTimeFormat(NUMBER_LOCALE[ctx.locale], { day: "numeric", month: "long" }).format(new Date(isoDate));
}
