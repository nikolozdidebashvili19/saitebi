import { FormAlert } from "@/components/auth/form-alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";
import type { WizardStep } from "@/lib/wizard";
import { StepButton } from "./step-button";

/** Error message plus Back / Continue; stays in view while a long form scrolls. */
export function WizardNav({
  back,
  backLabel,
  submitLabel,
  pending,
  error,
}: {
  back: { websiteId: string; step: WizardStep } | null;
  backLabel: string;
  submitLabel: string;
  pending: boolean;
  error: string | null;
}) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 mt-auto flex flex-col gap-3 py-3.5",
        // The bar spans the window; its buttons line up with the page. The shell clips the overflow.
        "before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:border-t before:border-border before:bg-surface",
      )}
    >
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <div className="flex items-center justify-between gap-2.5">
        {back ? (
          <StepButton
            websiteId={back.websiteId}
            target={back.step}
            disabled={pending}
            className={cn(buttonClasses("ghost", "lg"), "max-sm:border max-sm:border-border-strong max-sm:px-3.5 sm:-ml-6")}
          >
            <Icon name="arrow-left" className="size-5" />
            <span className="max-sm:sr-only">{backLabel}</span>
          </StepButton>
        ) : (
          <span className="max-sm:hidden" />
        )}
        <Button type="submit" size="lg" loading={pending} className="max-sm:flex-1">
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
