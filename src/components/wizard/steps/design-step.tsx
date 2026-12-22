"use client";

import { useState, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Textarea } from "@/components/ui/input";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { buildTheme, type ThemeWishes } from "@/lib/site/build-theme";
import { DESIGN_STYLES, FONT_STYLES } from "@/lib/validation/website";
import type { WebsiteDetail } from "@/server/website-dto";
import { WIZARD_FORM } from "../step-button";
import { useWizardSave } from "../use-wizard-save";
import { WithSketch, type Sketch } from "../site-sketch";
import { WizardNav } from "../wizard-nav";

const MAX_COLORS = 3;

export function DesignStep({
  website,
  baseTheme,
  sketch,
  t,
}: {
  website: WebsiteDetail;
  /** The chosen design before the owner's wishes. */
  baseTheme: Sketch["theme"];
  sketch: Sketch;
  t: Messages;
}) {
  const { save, targetOf, pending, error, errorFor } = useWizardSave(website.id, "design", t);
  const prefs = website.designPreferences ?? {};
  const td = t.wizard.design;
  const [colors, setColors] = useState<string[]>(prefs.colors ?? []);

  const [wishes, setWishes] = useState<ThemeWishes>({ fontStyle: prefs.fontStyle, theme: prefs.theme });

  function onInput(event: FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget);
    const theme = form.get("theme");
    setWishes({ fontStyle: String(form.get("fontStyle") ?? ""), theme: theme === "light" || theme === "dark" ? theme : null });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const designPreferences = {
      colors,
      style: String(form.get("style") ?? ""),
      fontStyle: String(form.get("fontStyle") ?? ""),
      theme: String(form.get("theme") ?? ""),
      instructions: String(form.get("instructions") ?? "").trim(),
    };
    void save({ designPreferences }, targetOf(event));
  }

  return (
    <form id={WIZARD_FORM} onSubmit={onSubmit} onInput={onInput} className="flex flex-1 flex-col gap-8">
      <WithSketch sketch={{ ...sketch, theme: buildTheme(baseTheme, { ...wishes, colors }) }} t={t}>
        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-medium">{td.colors}</legend>
          <p className="text-sm text-muted">{td.colorsHint}</p>
          <div className="flex flex-wrap items-center gap-3">
            {colors.map((color, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg border border-border-strong pl-2">
                <input
                  type="color"
                  value={color}
                  aria-label={`${td.colors} ${i + 1}`}
                  onChange={(e) => setColors((prev) => prev.map((c, j) => (j === i ? e.target.value.toUpperCase() : c)))}
                  className="size-6 cursor-pointer appearance-none overflow-hidden rounded-md border border-border bg-transparent p-0 [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
                />
                <span className="text-sm text-muted tabular-nums">{color}</span>
                <IconButton icon="close" label={td.removeColor} onClick={() => setColors((prev) => prev.filter((_, j) => j !== i))} />
              </div>
            ))}
            {colors.length < MAX_COLORS && (
              <Button variant="secondary" onClick={() => setColors((prev) => [...prev, "#1C1A17"])}>
                <Icon name="plus" />
                {td.addColor}
              </Button>
            )}
          </div>
          {errorFor("designPreferences.colors") && (
            <p role="alert" className="text-sm text-danger">
              {errorFor("designPreferences.colors")}
            </p>
          )}
        </fieldset>

        <ChoiceGroup
          name="style"
          legend={td.style}
          options={[["", td.noPreference], ...DESIGN_STYLES.map((s) => [s, td.styles[s]] as const)]}
          defaultValue={prefs.style ?? ""}
        />
        <ChoiceGroup
          name="fontStyle"
          legend={td.fontStyle}
          options={[["", td.noPreference], ...FONT_STYLES.map((f) => [f, td.fonts[f]] as const)]}
          defaultValue={prefs.fontStyle ?? ""}
        />
        <ChoiceGroup
          name="theme"
          legend={td.theme}
          options={[["", td.themes.template], ["light", td.themes.light], ["dark", td.themes.dark]]}
          defaultValue={prefs.theme ?? ""}
        />

        <Textarea
          label={td.instructions}
          name="instructions"
          placeholder={td.instructionsPlaceholder}
          defaultValue={prefs.instructions ?? ""}
          maxLength={1000}
          error={errorFor("designPreferences.instructions")}
        />

      </WithSketch>

      <WizardNav
        back={{ websiteId: website.id, step: "template" }}
        backLabel={t.wizard.back}
        submitLabel={t.wizard.continue}
        pending={pending}
        error={error}
      />
    </form>
  );
}

function ChoiceGroup({
  name,
  legend,
  options,
  defaultValue,
}: {
  name: string;
  legend: string;
  options: readonly (readonly [string, string])[];
  defaultValue: string;
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, label]) => (
          <label
            key={value || "none"}
            className={cn(
              "inline-flex min-h-9 cursor-pointer items-center rounded-lg border border-border-strong bg-surface px-3 text-sm transition-colors duration-150 hover:bg-subtle",
              "has-checked:border-accent has-checked:bg-accent-soft has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent",
            )}
          >
            <input type="radio" name={name} value={value} defaultChecked={value === defaultValue} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
