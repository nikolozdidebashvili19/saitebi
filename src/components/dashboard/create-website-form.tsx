"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { WizardNav } from "@/components/wizard/wizard-nav";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";
import { stepHref } from "@/lib/wizard";
import type { Locale, Messages } from "@/i18n/types";
import type { WebsiteDetail } from "@/server/website-dto";
import { BusinessTypePicker } from "./business-type-picker";

export function CreateWebsiteForm({ locale, t }: { locale: Locale; t: Messages }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const result = await apiRequest<WebsiteDetail>("/api/websites", {
      method: "POST",
      body: JSON.stringify({
        businessName: String(form.get("businessName")).trim(),
        businessType: form.get("businessType"),
        language: locale,
      }),
    });
    if (!result.ok) {
      setError(apiErrorMessage(result.code, t.apiErrors));
      setPending(false);
      return;
    }
    router.push(stepHref(result.data.id, "info"));
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-8">
      <div className="max-w-110">
        <Input
          label={t.createWebsite.nameLabel}
          name="businessName"
          placeholder={t.createWebsite.namePlaceholder}
          required
          maxLength={120}
          autoComplete="organization"
          className="h-12"
        />
      </div>
      <BusinessTypePicker name="businessType" legend={t.createWebsite.typeLabel} t={t.businessTypes} />
      <WizardNav back={null} backLabel={t.wizard.back} submitLabel={t.wizard.continue} pending={pending} error={error} />
    </form>
  );
}
