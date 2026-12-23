"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/state";
import type { Locale, Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { TemplateSummary } from "@/server/templates";
import type { WebsiteDetail } from "@/server/website-dto";
import { SITE_FONT_VARIABLES } from "@/site/fonts";
import { WIZARD_FORM } from "../step-button";
import { sampleItems } from "../sample-items";
import { templateExample } from "../template-example";
import { useWizardSave } from "../use-wizard-save";
import { WizardNav } from "../wizard-nav";
import { TemplateSample } from "./template-sample";

export function TemplateStep({
  website,
  templates,
  coverUrl,
  locale,
  t,
}: {
  website: WebsiteDetail;
  templates: TemplateSummary[];
  /** The owner's cover photo, shown in the samples. */
  coverUrl: string | null;
  locale: Locale;
  t: Messages;
}) {
  const { save, go, targetOf, isForward, pending, error } = useWizardSave(website.id, "template", t);
  const [selected, setSelected] = useState(
    templates.some((tpl) => tpl.id === website.templateId) ? website.templateId : null,
  );
  const [missing, setMissing] = useState(false);
  const ownItems = sampleItems(website.details, 3);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = targetOf(event);
    if (selected) void save({ templateId: selected }, target);
    else if (isForward(target)) setMissing(true);
    else go(target);
  }

  if (templates.length === 0) return <EmptyState icon="palette" title={t.wizard.template.none} />;

  return (
    <form id={WIZARD_FORM} onSubmit={onSubmit} className="flex flex-1 flex-col gap-8">
      <fieldset className={SITE_FONT_VARIABLES}>
        <legend className="sr-only">{t.wizard.steps.template.title}</legend>
        <div className="grid gap-x-6.5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((tpl) => {
            const checked = selected === tpl.id;
            const example = templateExample(website.businessType, tpl.variants.hero, t);
            return (
              <label key={tpl.id} className="group relative flex cursor-pointer flex-col gap-3.5">
                <input
                  type="radio"
                  name="templateId"
                  value={tpl.id}
                  checked={checked}
                  onChange={() => {
                    setSelected(tpl.id);
                    setMissing(false);
                  }}
                  className="sr-only"
                />
                <div
                  className={cn(
                    "overflow-hidden rounded-xl transition-shadow duration-150",
                    "group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-2 group-has-focus-visible:outline-accent",
                    checked ? "ring-3 ring-accent" : "ring-1 ring-border group-hover:shadow-floating",
                  )}
                >
                  <TemplateSample template={tpl} name={website.businessName} coverUrl={coverUrl ?? example.photo} sample={ownItems ?? example.sample} locale={locale} t={t} />
                </div>
                <div>
                  <p className="flex flex-wrap items-center justify-between gap-x-3">
                    <span className="text-lg font-semibold">{tpl.name[locale]}</span>
                    {checked && (
                      <span className="flex items-center gap-1.5 font-medium text-accent">
                        <Icon name="check" />
                        {t.wizard.template.selected}
                      </span>
                    )}
                  </p>
                  <p className="text-muted">{tpl.description[locale]}</p>
                </div>
              </label>
            );
          })}
        </div>
        {!(coverUrl && ownItems) && <p className="mt-8 text-muted">{t.wizard.template.exampleNote}</p>}
      </fieldset>
      <WizardNav
        back={{ websiteId: website.id, step: "photos" }}
        backLabel={t.wizard.back}
        submitLabel={t.wizard.continue}
        pending={pending}
        error={missing ? t.wizard.template.required : error}
      />
    </form>
  );
}
