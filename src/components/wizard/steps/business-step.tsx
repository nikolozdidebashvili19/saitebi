"use client";

import type { FormEvent } from "react";
import { BusinessTypePicker } from "@/components/dashboard/business-type-picker";
import { Input } from "@/components/ui/input";
import type { Messages } from "@/i18n/types";
import type { WebsiteDetail } from "@/server/website-dto";
import { WIZARD_FORM } from "../step-button";
import { useWizardSave } from "../use-wizard-save";
import { WizardNav } from "../wizard-nav";

export function BusinessStep({ website, t }: { website: WebsiteDetail; t: Messages }) {
  const { save, targetOf, pending, error, errorFor } = useWizardSave(website.id, "business", t);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void save(
      {
        businessName: String(form.get("businessName")).trim(),
        businessType: form.get("businessType"),
      },
      targetOf(event),
    );
  }

  return (
    <form id={WIZARD_FORM} onSubmit={onSubmit} className="flex flex-1 flex-col gap-8">
      <div className="max-w-110">
        <Input
          label={t.createWebsite.nameLabel}
          name="businessName"
          defaultValue={website.businessName}
          required
          maxLength={120}
          error={errorFor("businessName")}
          className="h-12"
        />
      </div>
      <BusinessTypePicker
        name="businessType"
        defaultValue={website.businessType}
        legend={t.createWebsite.typeLabel}
        t={t.businessTypes}
      />
      <WizardNav back={null} backLabel={t.wizard.back} submitLabel={t.wizard.continue} pending={pending} error={error} />
    </form>
  );
}
