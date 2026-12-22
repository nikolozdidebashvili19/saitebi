"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { Feature, MediaRole } from "@/lib/domain";
import { sectionsFor } from "@/lib/site/catalog";
import { detailFormsFor, detailRows } from "@/lib/wizard";
import type { MediaItem } from "@/server/media";
import type { WebsiteDetail } from "@/server/website-dto";
import { WIZARD_FORM } from "../step-button";
import { uploadPhoto } from "../upload-photo";
import { useWizardSave } from "../use-wizard-save";
import { WizardNav } from "../wizard-nav";
import { readDetails } from "./detail-fields";
import { typedItems, withoutItem } from "../sample-items";
import { WithSketch, type Sketch } from "../site-sketch";
import { DetailFields } from "./detail-list";

/** What the website includes. Ticking a choice opens what there is to fill in right below it. */
export function FeaturesStep({
  website,
  available,
  initial,
  photos: initialPhotos,
  maxUploadBytes,
  sketch,
  t,
}: {
  website: WebsiteDetail;
  /** Features this category offers, minus admin-disabled ones. */
  available: Feature[];
  /** Saved selection, or the category's recommendation on first visit. */
  initial: Feature[];
  /** Uploaded photos that items can use. */
  photos: MediaItem[];
  maxUploadBytes: number;
  sketch: Sketch;
  t: Messages;
}) {
  const { save, go, targetOf, isForward, pending, error, errorFor } = useWizardSave(website.id, "details", t);
  const [selected, setSelected] = useState(() => new Set(initial));
  const [photos, setPhotos] = useState(initialPhotos);
  const [items, setItems] = useState(sketch.items);
  const [empty, setEmpty] = useState(false);
  // Keep the category's display order.
  const chosen = available.filter((f) => selected.has(f));
  const active = detailFormsFor(chosen);
  const rows = detailRows(available);
  const simple = available.filter((f) => detailFormsFor([f]).length === 0);
  const tf = t.wizard.features;
  const names = t.wizard.featureNames;

  /** "Services and prices" for features that are filled in together. */
  function rowName(features: Feature[]): string {
    return features.map((f) => names[f].name).reduce((first, next) => format(tf.joined, { first, second: next.toLowerCase() }));
  }

  function toggle(features: Feature[], on: boolean) {
    setEmpty(false);
    setSelected((prev) => {
      const next = new Set(prev);
      for (const feature of features) {
        if (on) next.add(feature);
        else next.delete(feature);
      }
      return next;
    });
  }

  async function addPhoto(role: MediaRole, file: File) {
    const result = await uploadPhoto(website.id, role, file, maxUploadBytes, t);
    if ("error" in result) return result;
    setPhotos((all) => [...all, result.item]);
    return { id: result.item.id };
  }

  function onInput(event: FormEvent<HTMLFormElement>) {
    const typed = typedItems(new FormData(event.currentTarget));
    setItems((prev) => ({ ...prev, ...typed }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = targetOf(event);
    if (selected.size === 0) {
      // Nothing to save: only going on needs a choice.
      if (isForward(target)) setEmpty(true);
      else go(target);
      return;
    }
    const details = readDetails(new FormData(event.currentTarget), active, website.details);
    void save({ selectedFeatures: chosen, details }, target);
  }

  return (
    <form id={WIZARD_FORM} onSubmit={onSubmit} onInput={onInput} className="flex flex-1 flex-col gap-8">
      <WithSketch sketch={{ ...sketch, items, sections: sectionsFor(chosen) }} t={t}>
        {rows.length > 0 && (
          <Group title={tf.withDetails} hint={tf.withDetailsHint}>
            <div className="divide-y divide-border rounded-2xl border border-border">
              {rows.map(({ form, features }) => {
                const on = active.includes(form);
                return (
                  <div key={form}>
                    <Choice
                      name={rowName(features)}
                      description={form === "booking" ? names[features[0]].description : t.wizard.details.forms[form].hint}
                      checked={on}
                      onChange={(checked) => toggle(features, checked)}
                      className="px-4 py-4 sm:px-6"
                    />
                    {/* Unticked forms stay on the page, hidden, so nothing typed is lost. */}
                    <fieldset hidden={!on} disabled={!on} aria-label={rowName(features)} className="min-w-0 px-4 pb-5 sm:pr-6 sm:pl-15">
                      <DetailFields form={form} details={website.details} photos={photos} onAddPhoto={addPhoto} onRemove={(itemId) => setItems((prev) => withoutItem(prev, itemId))} errorFor={errorFor} t={t} />
                    </fieldset>
                  </div>
                );
              })}
            </div>
          </Group>
        )}
        {simple.length > 0 && (
          <Group title={tf.simple} hint={tf.simpleHint}>
            <div className="grid gap-x-8 sm:grid-cols-2">
              {simple.map((feature) => (
                <Choice
                  key={feature}
                  {...names[feature]}
                  checked={selected.has(feature)}
                  onChange={(checked) => toggle([feature], checked)}
                  className="py-3"
                />
              ))}
            </div>
          </Group>
        )}
      </WithSketch>
      <WizardNav
        back={{ websiteId: website.id, step: "info" }}
        backLabel={t.wizard.back}
        submitLabel={t.wizard.continue}
        pending={pending}
        error={empty ? tf.none : error}
      />
    </form>
  );
}

function Group({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 mb-4 text-muted">{hint}</p>
      {children}
    </section>
  );
}

/** A checkbox with a name and what it means; the whole row can be clicked. */
function Choice({
  name,
  description,
  checked,
  onChange,
  className,
}: {
  name: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className: string;
}) {
  return (
    <label className={cn("group relative flex cursor-pointer items-start gap-3.5", className)}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="mt-0.5 flex size-5.5 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface text-transparent transition-colors duration-150 group-hover:border-accent peer-checked:border-accent peer-checked:bg-accent peer-checked:text-accent-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
      >
        <Icon name="check" />
      </span>
      <span>
        <span className="block font-medium">{name}</span>
        <span className="block text-[15px] leading-normal text-muted">{description}</span>
      </span>
    </label>
  );
}
