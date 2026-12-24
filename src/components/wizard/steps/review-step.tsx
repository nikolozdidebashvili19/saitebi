import Link from "next/link";
import type { ReactNode } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { buttonClasses } from "@/components/ui/button";
import { format } from "@/i18n/format";
import type { Locale, Messages } from "@/i18n/types";
import type { Feature } from "@/lib/domain";
import { detailFormsFor, missingInfo, stepHref, type WizardPage } from "@/lib/wizard";
import type { MediaItem } from "@/server/media";
import type { TemplateSummary } from "@/server/templates";
import type { WebsiteDetail } from "@/server/website-dto";
import { WithSketch, type Sketch } from "../site-sketch";
import { GenerateButton } from "@/components/generation/generate-button";

export function ReviewStep({
  website,
  template,
  photos,
  sketch,
  locale,
  t,
}: {
  website: WebsiteDetail;
  template: TemplateSummary | null;
  photos: MediaItem[];
  sketch: Sketch;
  locale: Locale;
  t: Messages;
}) {
  const tw = t.wizard;
  const info = website.businessInfo ?? {};
  const missing = missingInfo(info);
  const prefs = website.designPreferences ?? {};
  const features = website.selectedFeatures as Feature[];
  const none = <span className="text-muted">{tw.review.notProvided}</span>;

  const detailLines = detailFormsFor(features).map(
    (form) =>
      `${tw.details.forms[form].title}: ${
        form === "booking" ? website.details.booking.instructions || tw.review.notProvided : website.details[form].length
      }`,
  );

  return (
    <div className="flex flex-1 flex-col gap-8">
      <WithSketch sketch={sketch} t={t}>
        <dl className="divide-y divide-border border-y border-border">
          <Block step="business" website={website} t={t}>
            <p className="font-medium">{website.businessName}</p>
            <p className="text-muted">{t.businessTypes[website.businessType].name}</p>
          </Block>
          <Block step="info" website={website} t={t}>
            {info.shortDescription ? <p>{info.shortDescription}</p> : none}
            <p className="text-muted">
              {[info.phone, info.email, info.address].filter(Boolean).join(" · ") || tw.review.notProvided}
            </p>
          </Block>
          <Block step="features" website={website} t={t}>
            {features.length ? <p>{features.map((f) => tw.featureNames[f].name).join(", ")}</p> : none}
            {detailLines.length > 0 && (
              <ul className="text-muted">
                {detailLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </Block>
          <Block step="photos" website={website} t={t}>
            {photos.length ? (
              <ul className="flex flex-wrap gap-2">
                {photos.map((photo) => (
                  <li key={photo.id} className="size-12 overflow-hidden rounded-lg border border-border bg-subtle">
                    {/* eslint-disable-next-line @next/next/no-img-element -- already-optimized storage image */}
                    <img src={photo.sources[0]?.url ?? photo.url} alt="" className="size-full object-cover" />
                  </li>
                ))}
              </ul>
            ) : (
              none
            )}
          </Block>
          <Block step="template" website={website} t={t}>
            {template ? <p>{template.name[locale]}</p> : none}
          </Block>
          <Block step="design" website={website} t={t}>
            <div className="flex flex-wrap items-center gap-2">
              {(prefs.colors ?? []).map((c) => (
                <span key={c} title={c} className="size-5 rounded-full border border-border" style={{ background: c }} />
              ))}
              <span>
                {[
                  prefs.style && tw.design.styles[prefs.style as keyof typeof tw.design.styles],
                  prefs.fontStyle && tw.design.fonts[prefs.fontStyle as keyof typeof tw.design.fonts],
                  prefs.theme && tw.design.themes[prefs.theme as "light" | "dark"],
                ]
                  .filter(Boolean)
                  .join(" · ") || tw.design.noPreference}
              </span>
            </div>
            {prefs.instructions && <p className="text-muted">{prefs.instructions}</p>}
          </Block>
        </dl>
      </WithSketch>

      {website.status === "generating" ? (
        <Link href={`/dashboard/sites/${website.id}/generation`} className={buttonClasses("primary", "lg") + " mb-8 self-start"}>
          {t.generation.view}
        </Link>
      ) : website.hasContent ? (
        <div className="flex flex-col gap-4 pb-8">
          <FormAlert tone="success">{t.generation.alreadyGenerated}</FormAlert>
          <Link href="/dashboard" className={buttonClasses("primary", "lg") + " self-start"}>
            {tw.toDashboard}
          </Link>
        </div>
      ) : missing.length > 0 ? (
        <div className="flex flex-col gap-4 pb-8">
          <FormAlert tone="error">{format(tw.review.missing, { fields: missing.map((field) => tw.info[field]).join(", ") })}</FormAlert>
          <Link href={stepHref(website.id, "info")} className={buttonClasses("primary", "lg") + " self-start"}>
            {tw.review.fillIn}
          </Link>
        </div>
      ) : (
        <GenerateButton websiteId={website.id} t={t} />
      )}
    </div>
  );
}

function Block({
  step,
  website,
  t,
  children,
}: {
  step: WizardPage;
  website: WebsiteDetail;
  t: Messages;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-4.5">
      <div className="min-w-0 flex-1 gap-4 sm:grid sm:grid-cols-[230px_1fr]">
        <dt className="mb-1 text-muted">{t.wizard.steps[step].label}</dt>
        <dd className="flex min-w-0 flex-col gap-1 break-words">{children}</dd>
      </div>
      <Link
        href={stepHref(website.id, step)}
        aria-label={`${t.wizard.review.edit}: ${t.wizard.steps[step].label}`}
        className={buttonClasses("ghost", "sm") + " -my-1.5"}
      >
        {t.wizard.review.edit}
      </Link>
    </div>
  );
}
