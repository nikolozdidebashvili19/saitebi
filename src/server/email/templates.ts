import { messagesFor } from "@/i18n/dictionaries";
import { format } from "@/i18n/format";
import { untilDate } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import type { EmailMessage } from "./mailer";

interface Recipient {
  email: string;
  name?: string | null;
  locale?: string | null;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function layout(params: {
  recipient: Recipient;
  subject: string;
  body: string;
  button?: string;
  url?: string;
  /** Label/value rows shown under the body (escaped). */
  details?: [string, string][];
  /** Small print at the bottom; defaults to the "ignore if not you" line. */
  footer?: string;
}): EmailMessage {
  const t = messagesFor(params.recipient.locale).emails;
  const { name } = params.recipient;
  // Anyone can register a stranger's address under any "name"; one with a link in it must not reach their inbox.
  const greeting = name && name.length <= 80 && !/[/:@]|www\.|\.\w{2}/i.test(name) ? format(t.greeting, { name }) : t.greetingNoName;
  const link = params.button && params.url ? { label: params.button, url: params.url } : null;
  const linkHtml = link
    ? `<a href="${escapeHtml(link.url)}" style="display:inline-block;background:#6b3fd6;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:8px">${escapeHtml(link.label)}</a>`
    : "";
  const footer = params.footer ?? t.ignore;
  const details = params.details ?? [];
  const detailsHtml = details.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;font-size:15px;line-height:1.6">${details
        .map(([k, v]) => `<tr><td style="padding:2px 16px 2px 0;color:#6b6b76;vertical-align:top">${escapeHtml(k)}</td><td style="padding:2px 0;white-space:pre-line">${escapeHtml(v)}</td></tr>`)
        .join("")}</table>`
    : "";

  const html = `<!doctype html>
<html><body style="margin:0;background:#fafaf9;font-family:'Noto Sans Georgian',Arial,sans-serif;color:#14141a">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
    <table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border:1px solid #e4e4e0;border-radius:12px">
      <tr><td style="padding:32px">
        <p style="margin:0 0 24px;font-size:18px;font-weight:600">Saiti</p>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.6">${escapeHtml(greeting)}</p>
        <p style="margin:0 0 24px;font-size:15px;line-height:1.6">${escapeHtml(params.body)}</p>
        ${detailsHtml}
        ${linkHtml}
        <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#6b6b76">${escapeHtml(footer)}</p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  const detailsText = details.map(([k, v]) => `${k}: ${v}`).join("\n");
  const text = [greeting, params.body, detailsText, link ? `${link.label}: ${link.url}` : "", footer].filter(Boolean).join("\n\n");
  return { to: params.recipient.email, subject: params.subject, html, text };
}

export function verificationEmail(recipient: Recipient, url: string): EmailMessage {
  const t = messagesFor(recipient.locale).emails;
  return layout({ recipient, subject: t.verifySubject, body: t.verifyBody, button: t.verifyButton, url });
}

export function passwordResetEmail(recipient: Recipient, url: string): EmailMessage {
  const t = messagesFor(recipient.locale).emails;
  return layout({ recipient, subject: t.resetSubject, body: t.resetBody, button: t.resetButton, url });
}

/** Security notice after a reset; the link lets the owner take the account back. */
export function passwordChangedEmail(recipient: Recipient, url: string): EmailMessage {
  const t = messagesFor(recipient.locale).emails;
  return layout({ recipient, subject: t.passwordChangedSubject, body: t.passwordChangedBody, button: t.passwordChangedButton, url, footer: t.passwordChangedHint });
}

/** Leads to the page where the owner confirms that the account should be deleted. */
export function deleteAccountEmail(recipient: Recipient, url: string): EmailMessage {
  const t = messagesFor(recipient.locale).emails;
  return layout({ recipient, subject: t.deleteAccountSubject, body: t.deleteAccountBody, button: t.deleteAccountButton, url, footer: t.deleteAccountHint });
}

/** Tells the old address that support moved the account to another one, which is not named here. */
export function emailChangedEmail(recipient: Recipient, supportEmail?: string): EmailMessage {
  const t = messagesFor(recipient.locale).emails;
  return layout({
    recipient,
    subject: t.emailChangedSubject,
    body: t.emailChangedBody,
    ...(supportEmail && { button: t.emailChangedButton, url: `mailto:${supportEmail}` }),
    footer: t.emailChangedHint,
  });
}

/** Sent a few days before the free trial turns into a paid subscription. */
export function trialEndingEmail(
  recipient: Recipient,
  input: { siteName: string; trialEnd: Date; priceMinor: number; currency: string; url: string },
): EmailMessage {
  const t = messagesFor(recipient.locale);
  const values = {
    site: input.siteName,
    date: untilDate(input.trialEnd.toISOString(), t),
    price: formatPrice(input.priceMinor, input.currency, recipient.locale === "en" ? "en" : "ka"),
  };
  return layout({
    recipient,
    subject: format(t.emails.trialEndingSubject, values),
    body: format(t.emails.trialEndingBody, values),
    button: t.dashboard.manageSubscription,
    url: input.url,
    footer: t.emails.trialEndingHint,
  });
}

export function paymentFailedEmail(recipient: Recipient, input: { siteName: string; until: Date; url: string }): EmailMessage {
  const t = messagesFor(recipient.locale);
  const values = { site: input.siteName, date: untilDate(input.until.toISOString(), t) };
  return layout({
    recipient,
    subject: format(t.emails.paymentFailedSubject, values),
    body: format(t.emails.paymentFailedBody, values),
    button: t.billing.updateCard,
    url: input.url,
    footer: t.emails.paymentFailedHint,
  });
}

export interface SiteMessageEmailInput {
  siteName: string;
  /** `booked` is a visit already in the calendar; the others wait for the owner's answer. */
  kind: "contact" | "appointment" | "table" | "booked";
  fields: { name: string; phone?: string; email?: string; message?: string; date?: string; time?: string; guests?: number; service?: string; staff?: string };
  dashboardUrl: string;
}

/** Tells the owner about a form submission on their site, in the owner's language. */
export function siteMessageEmail(recipient: Recipient, input: SiteMessageEmailInput): EmailMessage {
  const t = messagesFor(recipient.locale);
  const form = t.site.form;
  const f = input.fields;
  const rows: [string, string | number | undefined][] = [
    [t.emails.customerName, f.name],
    [form.phone, f.phone],
    [form.email, f.email],
    [form.service, f.service],
    [t.site.booking.specialist, f.staff],
    [form.date, f.date],
    [form.time, f.time],
    [form.guests, f.guests],
    [form.message, f.message],
  ];
  return layout({
    recipient,
    subject: format(
      { contact: t.emails.messageSubject, appointment: t.emails.bookingSubject, table: t.emails.bookingSubject, booked: t.emails.bookedSubject }[input.kind],
      { site: input.siteName },
    ),
    body: format(input.kind === "booked" ? t.emails.bookedIntro : t.emails.messageIntro, { site: input.siteName }),
    details: rows.filter((r): r is [string, string | number] => r[1] !== undefined && r[1] !== "").map(([k, v]) => [k, String(v)]),
    button: input.kind === "booked" ? t.emails.openBookings : t.emails.openMessages,
    url: input.dashboardUrl,
    footer: input.kind === "booked" ? t.emails.bookedHint : t.emails.replyHint,
  });
}
