"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { Checkbox, FIELD, Input, Textarea } from "@/components/ui/input";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { SOCIAL_PLATFORMS } from "@/lib/validation/website";
import type { WebsiteDetail } from "@/server/website-dto";
import { WIZARD_FORM } from "../step-button";
import { useWizardSave } from "../use-wizard-save";
import { WithSketch, type Sketch } from "../site-sketch";
import { WizardNav } from "../wizard-nav";

const DAYS = [0, 1, 2, 3, 4, 5, 6]; // Monday = 0

export function InfoStep({ website, sketch, t }: { website: WebsiteDetail; sketch: Sketch; t: Messages }) {
  const { save, targetOf, pending, error, errorFor } = useWizardSave(website.id, "info", t);
  const info = website.businessInfo ?? {};
  const ti = t.wizard.info;

  const savedHours = new Map((info.workingHours ?? []).map((h) => [h.day, h]));
  const [closed, setClosed] = useState(() => DAYS.map((d) => Boolean(savedHours.get(d)?.closed)));
  const [typed, setTyped] = useState<Partial<Sketch>>({});
  // Index in the submitted array -> day, to place server errors on the right row.
  const [sentDays, setSentDays] = useState<number[]>([]);
  const [sentPlatforms, setSentPlatforms] = useState<string[]>([]);

  function onInput(event: FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    setTyped({ description: text("shortDescription"), phone: text("phone"), address: text("address") });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();

    const workingHours = DAYS.flatMap((day) => {
      const open = text(`open-${day}`);
      const close = text(`close-${day}`);
      if (closed[day]) return [{ day, closed: true }];
      // A day with no times is left out: the owner did not say.
      return open || close ? [{ day, closed: false, open, close }] : [];
    });
    setSentDays(workingHours.map((h) => h.day));
    const socialLinks = SOCIAL_PLATFORMS.flatMap((platform) => {
      const url = text(`social-${platform}`);
      return url ? [{ platform, url }] : [];
    });
    setSentPlatforms(socialLinks.map((l) => l.platform));

    const businessInfo = {
      shortDescription: text("shortDescription"),
      fullDescription: text("fullDescription"),
      address: text("address"),
      phone: text("phone"),
      email: text("email"),
      socialLinks,
      workingHours,
      ...(info.location && { location: info.location }),
    };
    void save({ businessInfo }, targetOf(event));
  }

  const hoursError = (day: number) => {
    const index = sentDays.indexOf(day);
    if (index < 0) return undefined;
    return errorFor(`businessInfo.workingHours.${index}.open`) ?? errorFor(`businessInfo.workingHours.${index}.close`);
  };
  const socialUrl = (platform: string) => info.socialLinks?.find((l) => l.platform === platform)?.url;
  const socialError = (platform: string) => {
    const index = sentPlatforms.indexOf(platform);
    return index < 0 ? undefined : errorFor(`businessInfo.socialLinks.${index}.url`);
  };

  return (
    <form id={WIZARD_FORM} onSubmit={onSubmit} onInput={onInput} className="flex flex-1 flex-col gap-8">
      <WithSketch sketch={{ ...sketch, ...typed }} t={t}>
        <div className="flex flex-col gap-5">
          <Textarea
            label={ti.shortDescription}
            hint={ti.shortDescriptionHint}
            name="shortDescription"
            defaultValue={info.shortDescription ?? ""}
            maxLength={300}
            className="min-h-20"
            error={errorFor("businessInfo.shortDescription")}
          />
          <Textarea
            label={ti.fullDescription}
            name="fullDescription"
            defaultValue={info.fullDescription ?? ""}
            maxLength={5000}
            error={errorFor("businessInfo.fullDescription")}
          />
          <Input label={ti.address} name="address" defaultValue={info.address ?? ""} maxLength={300} autoComplete="street-address" error={errorFor("businessInfo.address")} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label={ti.phone} hint={ti.phoneHint} name="phone" type="tel" defaultValue={info.phone ?? ""} autoComplete="tel" error={errorFor("businessInfo.phone")} />
            <Input label={ti.email} name="email" type="email" defaultValue={info.email ?? ""} autoComplete="email" error={errorFor("businessInfo.email")} />
          </div>
        </div>

        <div className="border-b border-border">
          <Disclosure title={ti.hoursTitle} open={savedHours.size > 0}>
            {DAYS.map((day) => {
              const saved = savedHours.get(day);
              const dayError = hoursError(day);
              return (
                <div key={day} className="flex flex-col gap-1">
                  <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[140px_auto_1fr]">
                    <span className="text-sm font-medium">{t.calendar.weekdays[day]}</span>
                    <Checkbox
                      label={ti.closed}
                      checked={closed[day]}
                      onChange={(e) => setClosed((prev) => prev.map((c, i) => (i === day ? e.target.checked : c)))}
                    />
                    <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                      <input
                        type="time"
                        name={`open-${day}`}
                        aria-label={`${t.calendar.weekdays[day]} — ${ti.opens}`}
                        defaultValue={saved?.open ?? ""}
                        disabled={closed[day]}
                        aria-invalid={dayError ? true : undefined}
                        className={cn(FIELD, "h-10 min-w-0 flex-1")}
                      />
                      <span className="text-muted">–</span>
                      <input
                        type="time"
                        name={`close-${day}`}
                        aria-label={`${t.calendar.weekdays[day]} — ${ti.closes}`}
                        defaultValue={saved?.close ?? ""}
                        disabled={closed[day]}
                        aria-invalid={dayError ? true : undefined}
                        className={cn(FIELD, "h-10 min-w-0 flex-1")}
                      />
                    </div>
                  </div>
                  {dayError && (
                    <p role="alert" className="text-sm text-danger">
                      {dayError}
                    </p>
                  )}
                </div>
              );
            })}
          </Disclosure>
          <Disclosure title={ti.socialsTitle} hint={ti.socialHint} open={Boolean(info.socialLinks?.length)}>
            <div className="grid gap-4 sm:grid-cols-2">
              {SOCIAL_PLATFORMS.map((platform) => (
                <Input
                  key={platform}
                  label={ti.socials[platform]}
                  name={`social-${platform}`}
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  defaultValue={socialUrl(platform) ?? ""}
                  error={socialError(platform)}
                />
              ))}
            </div>
          </Disclosure>
        </div>

      </WithSketch>

      <WizardNav
        back={{ websiteId: website.id, step: "business" }}
        backLabel={t.wizard.back}
        submitLabel={t.wizard.continue}
        pending={pending}
        error={error}
      />
    </form>
  );
}

/** Optional questions stay closed until they are wanted. */
function Disclosure({ title, hint, open, children }: { title: string; hint?: string; open: boolean; children: ReactNode }) {
  return (
    // A field the browser rejects must be visible for its message to show.
    <details open={open} onInvalidCapture={(e) => e.currentTarget.setAttribute("open", "")} className="group border-t border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 font-medium focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        {title}
        <Icon name="chevron-right" className="text-muted transition-transform duration-150 group-open:rotate-90" />
      </summary>
      <div className="flex flex-col gap-4 pb-6">
        {hint && <p className="-mt-2 text-sm text-muted">{hint}</p>}
        {children}
      </div>
    </details>
  );
}
