"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Checkbox } from "@/components/ui/input";
import type { Locale, Messages } from "@/i18n/types";
import type { BusinessType } from "@/lib/domain";
import { sendAdminChange } from "./admin-request";

interface Template {
  id: string;
  name: { ka: string; en: string };
  category: BusinessType;
  isActive: boolean;
}

/** Which designs owners can choose, by type of business. Each tick is saved at once. */
export function TemplateToggles({ templates, locale, t }: { templates: Template[]; locale: Locale; t: Messages }) {
  const router = useRouter();
  const [active, setActive] = useState(() => new Set(templates.filter((tpl) => tpl.isActive).map((tpl) => tpl.id)));
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<{ category: BusinessType; text: string } | null>(null);

  async function toggle({ id, category }: Template, isActive: boolean) {
    setPending(id);
    const message = await sendAdminChange(`/api/admin/templates/${id}`, { isActive }, t);
    setError(message ? { category, text: message } : null);
    setPending(null);
    if (message) return;
    setActive((before) => {
      const after = new Set(before);
      if (isActive) after.add(id);
      else after.delete(id);
      return after;
    });
    router.refresh();
  }

  const categories = [...new Set(templates.map((tpl) => tpl.category))];
  return (
    <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
      {categories.map((category) => (
        <fieldset key={category} className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">{t.businessTypes[category].name}</legend>
          {templates
            .filter((tpl) => tpl.category === category)
            .map((tpl) => (
              <Checkbox
                key={tpl.id}
                label={tpl.name[locale]}
                checked={active.has(tpl.id)}
                disabled={pending !== null}
                onChange={(e) => toggle(tpl, e.target.checked)}
              />
            ))}
          {error?.category === category && <FormAlert tone="error">{error.text}</FormAlert>}
        </fieldset>
      ))}
    </div>
  );
}
