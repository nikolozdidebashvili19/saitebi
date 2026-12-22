"use client";

import { useTransition } from "react";
import { Segmented } from "@/components/ui/segmented";
import { setLocale } from "@/i18n/actions";
import { LOCALES, type Locale } from "@/i18n/types";

const LABELS: Record<Locale, string> = { ka: "ქარ", en: "ENG" };

export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex">
      <Segmented
        label={label}
        value={current}
        disabled={pending}
        options={LOCALES.map((locale) => ({ value: locale, label: LABELS[locale] }))}
        onChange={(locale) => startTransition(() => setLocale(locale))}
      />
    </div>
  );
}
