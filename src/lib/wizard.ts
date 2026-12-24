import type { Feature } from "@/lib/domain";
import type { DetailListKey } from "@/lib/validation/details";

/**
 * Wizard steps in order. `Website.wizardStep` stores how many are completed,
 * so the owner can leave and resume.
 */
export const WIZARD_STEPS = ["business", "info", "features", "details", "photos", "template", "design", "review"] as const;
export type WizardStep = (typeof WIZARD_STEPS)[number];
/** Steps with a page of their own: details are filled in next to the features they belong to. */
export type WizardPage = Exclude<WizardStep, "details">;

export function pageOf(step: WizardStep): WizardPage {
  return step === "details" ? "features" : step;
}

/** The stages the owner sees; each groups one or more steps. */
export const WIZARD_PHASES = [
  { key: "business", steps: ["business"] },
  { key: "information", steps: ["info", "features", "details"] },
  { key: "photos", steps: ["photos"] },
  { key: "design", steps: ["template", "design"] },
  { key: "create", steps: ["review"] },
] as const satisfies readonly { key: string; steps: readonly WizardStep[] }[];

export function phaseIndex(step: WizardStep): number {
  return WIZARD_PHASES.findIndex((phase) => (phase.steps as readonly WizardStep[]).includes(step));
}

export function isWizardStep(value: string): value is WizardStep {
  return (WIZARD_STEPS as readonly string[]).includes(value);
}

export function stepIndex(step: WizardStep): number {
  return WIZARD_STEPS.indexOf(step);
}

export function nextStep(step: WizardStep): WizardStep | null {
  return WIZARD_STEPS[stepIndex(step) + 1] ?? null;
}

export function previousStep(step: WizardStep): WizardStep | null {
  return WIZARD_STEPS[stepIndex(step) - 1] ?? null;
}

/** Where to resume: the first step not completed yet (or review when all are). */
export function resumeStep(completed: number): WizardPage {
  return pageOf(WIZARD_STEPS[Math.min(Math.max(completed, 0), WIZARD_STEPS.length - 1)]);
}

/** A step can be opened once every step before it is completed. */
export function canOpenStep(step: WizardStep, completed: number): boolean {
  return stepIndex(step) <= completed;
}

/** What every website needs before it can be built. The name and type are asked when it is created. */
export const REQUIRED_INFO = ["shortDescription", "address", "phone"] as const;
export type RequiredInfo = (typeof REQUIRED_INFO)[number];

export function missingInfo(info: Partial<Record<RequiredInfo, string | null>> | null | undefined): RequiredInfo[] {
  return REQUIRED_INFO.filter((field) => !info?.[field]?.trim());
}

export type DetailForm = DetailListKey | "booking";

/** Which detail forms a selected feature needs. */
const DETAIL_FORM_FEATURES: Record<DetailForm, Feature[]> = {
  services: ["services", "pricing", "training_programs"],
  products: ["products"],
  menu: ["menu"],
  memberships: ["memberships"],
  schedule: ["class_schedule"],
  team: ["team"],
  offers: ["offers"],
  reviews: ["reviews"],
  faq: ["faq"],
  booking: ["appointment_requests", "table_reservations"],
};

export const DETAIL_FORMS = Object.keys(DETAIL_FORM_FEATURES) as DetailForm[];

export function detailFormsFor(features: readonly Feature[]): DetailForm[] {
  return DETAIL_FORMS.filter((form) => DETAIL_FORM_FEATURES[form].some((f) => features.includes(f)));
}

/** One choice in the wizard: a form, and the features that are filled in with it. */
export interface DetailRow {
  form: DetailForm;
  features: Feature[];
}

/**
 * The features that need filling in, in the order given. Features that share a
 * form (services and prices) are one choice, so nothing is asked twice.
 */
export function detailRows(features: readonly Feature[]): DetailRow[] {
  const rows: DetailRow[] = [];
  for (const feature of features) {
    const [form] = detailFormsFor([feature]);
    if (!form) continue;
    const row = rows.find((r) => r.form === form);
    if (row) row.features.push(feature);
    else rows.push({ form, features: [feature] });
  }
  return rows;
}

export function stepHref(websiteId: string, step: WizardStep): string {
  return `/dashboard/sites/${websiteId}/setup/${step}`;
}
