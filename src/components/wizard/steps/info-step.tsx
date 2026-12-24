"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { Input, Textarea } from "@/components/ui/input";
import type { Messages } from "@/i18n/types";
import { socialUrl } from "@/lib/social-link";
import { SOCIAL_PLATFORMS } from "@/lib/validation/website";
import { weekFromSaved, weekToSaved } from "@/lib/working-hours";
import type { WebsiteDetail } from "@/server/website-dto";
import { WIZARD_FORM } from "../step-button";
import { useWizardSave } from "../use-wizard-save";
import { WithSketch, type Sketch } from "../site-sketch";
import { WizardNav } from "../wizard-nav";
import { HoursField } from "./hours-field";

export function InfoStep({ website, sketch, t }: { website: WebsiteDetail; sketch: Sketch; t: Messages }) {
  const { save, targetOf, pending, error, errorFor } = useWizardSave(website.id, "info", t);
  const info = website.businessInfo ?? {};
  const ti = t.wizard.info;

  const [week, setWeek] = useState(() => weekFromSaved(info.workingHours ?? []));
  const [typed, setTyped] = useState<Partial<Sketch>>({});
  // The submitted links in order, to place server errors on the right field.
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

    const socialLinks = SOCIAL_PLATFORMS.flatMap((platform) => {
      const url = socialUrl(platform, text(`social-${platform}`));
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
      workingHours: weekToSaved(week),
      ...(info.location && { location: info.location }),
    };
    void save({ businessInfo }, targetOf(event));
  }

  const savedLink = (platform: string) => info.socialLinks?.find((l) => l.platform === platform)?.url;
  const socialError = (platform: string) => {
    const index = sentPlatforms.indexOf(platform);
    return index < 0 ? undefined : errorFor(`businessInfo.socialLinks.${index}.url`);
  };

  return (
    // The server names the missing fields in the owner's language; the browser would use its own.
    <form id={WIZARD_FORM} noValidate onSubmit={onSubmit} onInput={onInput} className="flex flex-1 flex-col gap-8">
      <WithSketch sketch={{ ...sketch, ...typed }} t={t}>
        <div className="flex flex-col gap-5">
          <Textarea
            label={ti.shortDescription}
            hint={ti.shortDescriptionHint}
            name="shortDescription"
            required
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
          <Input label={ti.address} hint={ti.addressHint} name="address" required defaultValue={info.address ?? ""} maxLength={300} autoComplete="street-address" error={errorFor("businessInfo.address")} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label={ti.phone} hint={ti.phoneHint} name="phone" type="tel" required defaultValue={info.phone ?? ""} autoComplete="tel" error={errorFor("businessInfo.phone")} />
            <Input label={ti.email} name="email" type="email" defaultValue={info.email ?? ""} autoComplete="email" error={errorFor("businessInfo.email")} />
          </div>
        </div>

        {/* Every day of the week is sent, so an error's position is its day. */}
        <HoursField week={week} onChange={setWeek} errorOf={(day) => errorFor(`businessInfo.workingHours.${day}.close`)} t={t} />

        <div className="border-b border-border">
          <Disclosure title={ti.socialsTitle} hint={ti.socialHint} open={Boolean(info.socialLinks?.length)}>
            <div className="grid gap-4 sm:grid-cols-2">
              {SOCIAL_PLATFORMS.map((platform) => (
                <Input
                  key={platform}
                  label={ti.socials[platform]}
                  name={`social-${platform}`}
                  autoCapitalize="none"
                  spellCheck={false}
                  inputMode="url"
                  placeholder={platform === "website" ? "example.ge" : "@yourbusiness"}
                  defaultValue={savedLink(platform) ?? ""}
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
