"use client";

import { useRouter } from "next/navigation";
import type { ButtonHTMLAttributes } from "react";
import { stepHref, type WizardStep } from "@/lib/wizard";

/** Id of the current step's form, when the step has something to save. */
export const WIZARD_FORM = "wizard-form";

/** Another step, or leaving the setup for the dashboard. */
export type WizardTarget = WizardStep | "exit";

export function wizardHref(websiteId: string, target: WizardTarget): string {
  return target === "exit" ? "/dashboard" : stepHref(websiteId, target);
}

/** Goes to another step after saving what is typed on this one, so nothing is lost. */
export function StepButton({
  websiteId,
  target,
  ...props
}: { websiteId: string; target: WizardTarget } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type" | "onClick">) {
  const router = useRouter();

  function go() {
    const form = document.getElementById(WIZARD_FORM);
    if (!(form instanceof HTMLFormElement)) {
      router.push(wizardHref(websiteId, target));
      return;
    }
    // Required fields matter only when continuing. The submit handler runs before requestSubmit returns.
    form.noValidate = true;
    form.dataset.target = target;
    form.requestSubmit();
    form.noValidate = false;
    delete form.dataset.target;
  }

  return <button type="button" onClick={go} {...props} />;
}
