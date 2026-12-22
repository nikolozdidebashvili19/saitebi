import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { canOpenStep, phaseIndex, stepIndex, WIZARD_PHASES, type WizardStep } from "@/lib/wizard";
import { StepButton } from "./step-button";

/** Frame of website creation: exit, progress through the phases, and the step's title. */
export function WizardShell({
  websiteId = null,
  businessName,
  step,
  completed = 0,
  title,
  description,
  t,
  children,
}: {
  /** Null when there is nothing to go back to: before the website exists, and while it is generated. */
  websiteId?: string | null;
  businessName?: string;
  step: WizardStep;
  completed?: number;
  title: string;
  description?: ReactNode;
  t: Messages;
  children: ReactNode;
}) {
  const tw = t.wizard;
  const current = phaseIndex(step);
  const progress = format(tw.progress, { current: String(current + 1), total: String(WIZARD_PHASES.length) });
  const exit = (
    <>
      <span className="max-sm:sr-only">{websiteId ? tw.saveAndExit : tw.exit}</span>
      <Icon name="close" className="size-5 sm:hidden" />
    </>
  );
  const exitClasses = cn(buttonClasses("ghost", "md"), "max-sm:-mr-3 max-sm:px-3 sm:-mr-4.5");

  return (
    <div className="flex flex-1 flex-col overflow-x-clip bg-surface">
      <header className="border-b border-border px-4 max-sm:pb-3 sm:px-6">
        <div className="flex h-16 items-center gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Link href="/dashboard" className="flex shrink-0 max-sm:hidden">
              <Logo name={t.common.appName} />
            </Link>
            <p className="min-w-0 truncate font-semibold sm:hidden">{tw.phases[WIZARD_PHASES[current].key]}</p>
            <p className="min-w-0 truncate text-muted max-md:hidden">{businessName ?? tw.newWebsite}</p>
          </div>

          <nav aria-label={progress} className="max-sm:hidden">
            <ol className="flex items-center gap-3">
              {WIZARD_PHASES.map((phase, i) => {
                const open = websiteId !== null && i !== current && canOpenStep(phase.steps[0], completed);
                const done = stepIndex(phase.steps[phase.steps.length - 1]) < completed;
                const label = (
                  <>
                    <span
                      className={cn(
                        "flex size-6.5 shrink-0 items-center justify-center rounded-full text-sm font-medium",
                        i === current ? "bg-accent text-accent-foreground" : done ? "bg-accent-soft text-accent" : "bg-subtle-strong text-muted",
                      )}
                    >
                      {done && i !== current ? <Icon name="check" /> : i + 1}
                    </span>
                    <span className={cn("whitespace-nowrap", i !== current && "max-xl:sr-only")}>{tw.phases[phase.key]}</span>
                  </>
                );
                const classes = cn("flex items-center gap-2 rounded-md", i === current ? "font-semibold" : open ? "text-foreground" : "text-muted");
                return (
                  <Fragment key={phase.key}>
                    {i > 0 && <li aria-hidden className="h-px w-5 bg-border-strong" />}
                    <li aria-current={i === current ? "step" : undefined}>
                      {open ? (
                        <StepButton
                          websiteId={websiteId}
                          target={phase.steps[0]}
                          className={cn(classes, "cursor-pointer transition-colors duration-150 hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent")}
                        >
                          {label}
                        </StepButton>
                      ) : (
                        <span className={classes}>{label}</span>
                      )}
                    </li>
                  </Fragment>
                );
              })}
            </ol>
          </nav>

          <div className="flex items-center justify-end gap-2 sm:flex-1">
            <span className="text-muted sm:hidden">{progress}</span>
            {websiteId ? (
              <StepButton websiteId={websiteId} target="exit" className={exitClasses}>
                {exit}
              </StepButton>
            ) : (
              <Link href="/dashboard" className={exitClasses}>
                {exit}
              </Link>
            )}
          </div>
        </div>
        <div aria-hidden className="flex gap-1.5 sm:hidden">
          {WIZARD_PHASES.map((phase, i) => (
            <span key={phase.key} className={cn("h-1 flex-1 rounded-full", i <= current ? "bg-accent" : "bg-subtle-strong")} />
          ))}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-300 flex-1 flex-col gap-8 px-4 pt-7 sm:px-6 sm:pt-11">
        <div>
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight text-balance sm:text-[32px]">{title}</h1>
          {description && <p className="mt-2.5 text-[17px] text-muted sm:text-lg">{description}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
