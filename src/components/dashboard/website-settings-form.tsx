"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SEGMENT, SEGMENTED } from "@/components/ui/segmented";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";
import { SITE_LOCALES, type BusinessType, type SiteLocale } from "@/lib/domain";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { BusinessTypePicker } from "./business-type-picker";

export function WebsiteSettingsForm({
  websiteId,
  initial,
  t,
}: {
  websiteId: string;
  initial: { businessName: string; businessType: BusinessType; language: SiteLocale };
  t: Messages;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setMessage(null);

    const result = await apiRequest(`/api/websites/${websiteId}`, {
      method: "PATCH",
      body: JSON.stringify({
        businessName: String(form.get("businessName")).trim(),
        businessType: form.get("businessType"),
        language: form.get("language"),
      }),
    });
    setPending(false);
    if (!result.ok) {
      setMessage({ tone: "error", text: apiErrorMessage(result.code, t.apiErrors) });
      return;
    }
    setMessage({ tone: "success", text: t.websiteSettings.saved });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <Input
        label={t.createWebsite.nameLabel}
        name="businessName"
        defaultValue={initial.businessName}
        required
        maxLength={120}
      />
      <BusinessTypePicker
        name="businessType"
        defaultValue={initial.businessType}
        legend={t.createWebsite.typeLabel}
        t={t.businessTypes}
      />
      <fieldset>
        <legend className="mb-3 text-sm font-medium">{t.websiteSettings.languageLabel}</legend>
        <div className={SEGMENTED}>
          {SITE_LOCALES.map((locale) => (
            <label
              key={locale}
              className={cn(
                SEGMENT,
                "text-muted has-checked:bg-surface has-checked:text-foreground has-checked:shadow-raised has-focus-visible:outline-2 has-focus-visible:outline-accent",
              )}
            >
              <input
                type="radio"
                name="language"
                value={locale}
                defaultChecked={locale === initial.language}
                className="sr-only"
              />
              {t.websiteSettings.languages[locale]}
            </label>
          ))}
        </div>
      </fieldset>
      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
      <Button type="submit" loading={pending} className="self-start">
        {t.websiteSettings.save}
      </Button>
    </form>
  );
}
