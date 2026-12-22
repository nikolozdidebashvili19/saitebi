"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { WizardNav } from "@/components/wizard/wizard-nav";
import type { Messages } from "@/i18n/types";
import { apiRequest } from "@/lib/api-client";
import { generationErrorMessage, startErrorCode } from "./generation-error";

/** Starts generation from the review step and moves to the progress page. */
export function GenerateButton({ websiteId, t }: { websiteId: string; t: Messages }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await apiRequest(`/api/websites/${websiteId}/generate`, { method: "POST" });
    const progress = `/dashboard/sites/${websiteId}/generation`;
    if (result.ok) {
      router.push(progress);
      return;
    }
    const code = result.code === "forbidden" ? "email_not_verified" : startErrorCode(result.details);
    if (code === "already_generating") {
      router.push(progress);
      return;
    }
    setPending(false);
    setError(generationErrorMessage(code, t.generation));
  }

  return (
    <form onSubmit={onSubmit} className="sticky bottom-0 mt-auto">
      <WizardNav
        back={{ websiteId, step: "design" }}
        backLabel={t.wizard.back}
        submitLabel={t.generation.generate}
        pending={pending}
        error={error}
      />
    </form>
  );
}
