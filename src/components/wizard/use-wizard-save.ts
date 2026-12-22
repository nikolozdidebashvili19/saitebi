"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { Messages } from "@/i18n/types";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";
import { nextStep, stepIndex, type WizardStep } from "@/lib/wizard";
import type { FieldErrors } from "@/server/api";
import { wizardHref, type WizardTarget } from "./step-button";

function translateFieldError(path: string, message: string, t: Messages["fieldErrors"]): string {
  if (message in t) return t[message as keyof typeof t];
  if (path.endsWith(".url")) return t.invalid_url;
  return t.invalid;
}

/**
 * Saves one wizard step through the website API and moves on: to the next step
 * (which marks this one completed), or wherever a StepButton asked to go.
 * Server field errors are kept by dotted path for the form to display.
 */
export function useWizardSave(websiteId: string, step: WizardStep, t: Messages) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!Object.keys(fieldErrors).length) return;
    const field = document.querySelector<HTMLElement>("[aria-invalid=true]");
    field?.closest("details")?.setAttribute("open", "");
    field?.focus();
  }, [fieldErrors]);

  /** Where a submit of the step's form leads. */
  function targetOf(event: FormEvent<HTMLFormElement>): WizardTarget {
    return (event.currentTarget.dataset.target as WizardTarget | undefined) ?? nextStep(step) ?? "exit";
  }

  const isForward = (target: WizardTarget) => target !== "exit" && stepIndex(target) > stepIndex(step);

  function go(target: WizardTarget) {
    router.push(wizardHref(websiteId, target));
    // Pages kept for the browser's Back button would show the values from before this save.
    router.refresh();
  }

  async function save(payload: Record<string, unknown>, target: WizardTarget): Promise<void> {
    if (pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});

    const result = await apiRequest(`/api/websites/${websiteId}`, {
      method: "PATCH",
      body: JSON.stringify({ ...payload, ...(isForward(target) && { wizardStep: stepIndex(step) + 1 }) }),
    });
    if (result.ok) return go(target);

    setPending(false);
    if (result.code === "validation_failed" && result.details && typeof result.details === "object") {
      setFieldErrors(result.details as FieldErrors);
    }
    setError(apiErrorMessage(result.code, t.apiErrors));
  }

  function errorFor(path: string): string | undefined {
    const message = fieldErrors[path]?.[0];
    return message ? translateFieldError(path, message, t.fieldErrors) : undefined;
  }

  return { save, go, targetOf, isForward, pending, error, errorFor };
}
