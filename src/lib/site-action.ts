import type { IconName } from "@/components/ui/icon";
import type { Messages } from "@/i18n/types";
import type { WebsiteStatus } from "@/lib/domain";
import { resumeStep, stepHref, WIZARD_STEPS } from "@/lib/wizard";

/** The one thing to do next with a website: finish setup, watch or retry its creation, or edit it. */
export function siteAction(
  site: { id: string; status: WebsiteStatus; hasContent: boolean; wizardStep: number },
  t: Messages,
): { href: string; label: string; icon: IconName } {
  if (site.hasContent && site.status === "ready") {
    return { href: `/editor/${site.id}`, label: t.editor.edit, icon: "edit" };
  }
  if (site.status === "generating" || site.wizardStep >= WIZARD_STEPS.length) {
    return { href: `/dashboard/sites/${site.id}/generation`, label: t.generation.view, icon: "assistant" };
  }
  return { href: stepHref(site.id, resumeStep(site.wizardStep)), label: t.wizard.continueSetup, icon: "arrow-right" };
}
