"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox, Input, Select } from "@/components/ui/input";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { AI_MODELS } from "@/lib/ai/pricing";
import { AI_EFFORTS, NUMBER_SETTINGS, NUMBER_SETTING_KEYS, type AdminSettingsInput, type AdminSettingsValues, type NumberSetting } from "@/lib/admin-settings";
import { FEATURES } from "@/lib/domain";
import { sendAdminChange } from "./admin-request";

const GROUPS = {
  price: ["subscriptionPriceMinor", "trialDays", "gracePeriodDays"],
  allowance: ["limitGeneration", "limitEdit", "limitMajorEdit"],
  requests: ["aiMaxGenerationsPerUserPerDay", "aiMaxRequestsPerUserPerMinute", "aiMaxRequestsPerUserPerDay", "aiMaxConcurrentPerUser"],
  spending: ["aiMonthlySpendCapUsd", "aiFreeSpendCapUsd"],
  model: ["aiMaxInputChars", "aiMaxOutputTokens"],
  photos: ["maxMediaPerWebsite"],
} as const satisfies Record<string, readonly NumberSetting[]>;

/** Stored in tetri, typed in lari. */
const scaleOf = (key: NumberSetting) => (key === "subscriptionPriceMinor" ? 100 : 1);

export function SettingsForm({ values, t }: { values: AdminSettingsValues; t: Messages }) {
  const router = useRouter();
  const ts = t.admin.settings;
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const offered = new Set(form.getAll("features"));
    const entered = {
      ...Object.fromEntries(NUMBER_SETTING_KEYS.map((key) => [key, Math.round(Number(form.get(key)) * scaleOf(key))])),
      aiGenerationModel: form.get("aiGenerationModel"),
      aiGenerationEffort: form.get("aiGenerationEffort"),
      disabledFeatures: FEATURES.filter((f) => !offered.has(f)),
    } as AdminSettingsValues;
    // Only what was changed here, so another admin's change made meanwhile is not undone.
    const same = (key: keyof AdminSettingsValues) => String([entered[key]].flat().sort()) === String([values[key]].flat().sort());
    const changes: AdminSettingsInput = Object.fromEntries(
      (Object.keys(entered) as (keyof AdminSettingsValues)[]).filter((key) => !same(key)).map((key) => [key, entered[key]]),
    );
    if (!Object.keys(changes).length) return setMessage({ tone: "success", text: ts.nothing });

    setPending(true);
    setMessage(null);
    const error = await sendAdminChange("/api/admin/settings", changes, t);
    setPending(false);
    setMessage(error ? { tone: "error", text: error } : { tone: "success", text: ts.saved });
    if (!error) router.refresh();
  }

  const numberField = (key: NumberSetting) => {
    const scale = scaleOf(key);
    const min = NUMBER_SETTINGS[key].min / scale;
    const max = NUMBER_SETTINGS[key].max / scale;
    const text: { label: string; hint?: string } = ts.fields[key];
    const range = format(ts.range, { min: String(min), max: String(max) });
    return (
      <Input
        key={key}
        name={key}
        type="number"
        inputMode={scale > 1 ? "decimal" : "numeric"}
        required
        min={min}
        max={max}
        step={1 / scale}
        defaultValue={values[key] / scale}
        label={text.label}
        hint={text.hint ? `${text.hint} ${range}` : range}
      />
    );
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <Card className="divide-y divide-border">
        {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((group) => (
          <Group key={group} {...ts.groups[group]}>
            {group === "model" && (
              <>
                <Select name="aiGenerationModel" label={ts.fields.aiGenerationModel.label} defaultValue={values.aiGenerationModel}>
                  {AI_MODELS.map((model) => (
                    <option key={model} value={model}>
                      {ts.models[model]}
                    </option>
                  ))}
                </Select>
                <Select name="aiGenerationEffort" label={ts.fields.aiGenerationEffort.label} hint={ts.fields.aiGenerationEffort.hint} defaultValue={values.aiGenerationEffort}>
                  {AI_EFFORTS.map((effort) => (
                    <option key={effort} value={effort}>
                      {ts.efforts[effort]}
                    </option>
                  ))}
                </Select>
              </>
            )}
            {GROUPS[group].map(numberField)}
          </Group>
        ))}
        <Group {...ts.groups.features}>
          {FEATURES.map((feature) => (
            <Checkbox key={feature} name="features" value={feature} defaultChecked={!values.disabledFeatures.includes(feature)} label={t.wizard.featureNames[feature].name} />
          ))}
        </Group>
      </Card>
      <div className="sticky bottom-0 flex flex-wrap items-center gap-4 border-t border-border bg-background py-4">
        <Button type="submit" loading={pending}>
          {ts.save}
        </Button>
        {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
      </div>
    </form>
  );
}

function Group({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <fieldset className="p-6 md:p-8">
      <legend className="sr-only">{title}</legend>
      <div className="grid gap-x-12 gap-y-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <p aria-hidden className="text-lg font-semibold">
            {title}
          </p>
          <p className="mt-1 text-muted">{text}</p>
        </div>
        <div className="grid items-start gap-x-6 gap-y-5 sm:grid-cols-2">{children}</div>
      </div>
    </fieldset>
  );
}
