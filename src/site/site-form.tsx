"use client";

import { useState, type FormEvent } from "react";
import { cn } from "@/lib/cn";
import type { Messages } from "@/i18n/types";

export type SiteFormKind = "contact" | "appointment" | "table";

/**
 * Contact and booking form on generated sites. Messages go to the owner
 * through our API; in preview and the editor the form is shown but disabled.
 */
export function SiteForm({
  websiteId,
  kind,
  disabled,
  services,
  t,
}: {
  websiteId: string;
  kind: SiteFormKind;
  disabled: boolean;
  services: string[];
  t: Messages["site"]["form"];
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "rate_limited">("idle");
  // Bots tend to submit instantly; the server rejects implausibly fast submissions.
  const [startedAt] = useState(() => Date.now());

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    setState("sending");
    const res = await fetch(`/api/sites/${websiteId}/messages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind,
        name: value("name"),
        phone: value("phone"),
        email: value("email"),
        message: value("message"),
        date: value("date"),
        time: value("time"),
        guests: value("guests"),
        service: value("service"),
        company: value("company"),
        elapsedMs: Date.now() - startedAt,
      }),
    }).catch(() => null);
    setState(res?.ok ? "sent" : res?.status === 429 ? "rate_limited" : "error");
  }

  if (state === "sent") {
    return (
      <p role="status" className="s-surface s-radius p-6 text-lg font-medium">
        {t.sent}
      </p>
    );
  }

  const field = "flex flex-col gap-1.5 text-sm font-medium";
  const booking = kind !== "contact";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <fieldset disabled={disabled || state === "sending"} className="grid gap-4 sm:grid-cols-2">
        <label className={field}>
          {t.name}
          <input name="name" required maxLength={100} autoComplete="name" className="s-input font-normal" />
        </label>
        <label className={field}>
          {t.phone}
          <input name="phone" type="tel" required={booking} maxLength={30} autoComplete="tel" className="s-input font-normal" />
        </label>
        {!booking && (
          <label className={cn(field, "sm:col-span-2")}>
            {t.email}
            <input name="email" type="email" maxLength={254} autoComplete="email" className="s-input font-normal" />
          </label>
        )}
        {kind === "appointment" && services.length > 0 && (
          <label className={cn(field, "sm:col-span-2")}>
            {t.service}
            <select name="service" className="s-input font-normal">
              <option value="">{t.anyService}</option>
              {services.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
        {booking && (
          <>
            <label className={field}>
              {t.date}
              <input name="date" type="date" required className="s-input font-normal" />
            </label>
            <label className={field}>
              {t.time}
              <input name="time" type="time" className="s-input font-normal" />
            </label>
          </>
        )}
        {kind === "table" && (
          <label className={field}>
            {t.guests}
            <input name="guests" type="number" min={1} max={50} required className="s-input font-normal" />
          </label>
        )}
        <label className={cn(field, "sm:col-span-2")}>
          {t.message}
          <textarea name="message" required={!booking} maxLength={2000} rows={4} className="s-input font-normal" />
        </label>
        {/* Honeypot: hidden from people, filled in by bots. */}
        <label aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </fieldset>
      {disabled && <p className="s-muted text-sm">{t.previewDisabled}</p>}
      {(state === "error" || state === "rate_limited") && (
        <p role="alert" className="text-sm font-medium">
          {state === "rate_limited" ? t.rateLimited : t.error}
        </p>
      )}
      <button type="submit" disabled={disabled || state === "sending"} className="s-btn s-btn-primary self-start disabled:opacity-60">
        {kind === "contact" ? t.sendMessage : kind === "table" ? t.requestTable : t.requestBooking}
      </button>
    </form>
  );
}
