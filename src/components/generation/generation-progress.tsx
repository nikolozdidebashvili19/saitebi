"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { SiteThumbnail } from "@/components/dashboard/site-thumbnail";
import { Button, buttonClasses, Spinner } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { apiRequest } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import { stepHref } from "@/lib/wizard";
import type { WebsiteDetail } from "@/server/website-dto";
import { generationErrorMessage, startErrorCode } from "./generation-error";
import { PlanPreview, type GenerationPlan } from "./plan-preview";

const PHASES = ["planning", "writing", "assembling", "saving"] as const;
const POLL_MS = 2000;

/**
 * Shows the phase the server has actually recorded; nothing advances on a
 * timer. Polls while the website is generating.
 */
export function GenerationProgress({
  initial,
  sections,
  plan,
  t,
}: {
  initial: WebsiteDetail;
  /** Section types of the generated content, when it exists. */
  sections: string[];
  /** What is being built; null when it cannot be worked out. */
  plan: GenerationPlan | null;
  t: Messages;
}) {
  const router = useRouter();
  const [site, setSite] = useState(initial);
  const [retryError, setRetryError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const tg = t.generation;

  useEffect(() => {
    if (site.status !== "generating") return;
    const timer = setTimeout(async () => {
      const result = await apiRequest<WebsiteDetail>(`/api/websites/${site.id}`);
      // A finished generation changes the title and section list, which come from the server.
      if (result.ok && result.data.status === "ready") window.location.reload();
      else if (result.ok) setSite(result.data);
      // On a network error the effect re-runs with the same state on the next render cycle.
      else setSite((s) => ({ ...s }));
    }, POLL_MS);
    return () => clearTimeout(timer);
  }, [site]);

  async function retry() {
    setRetrying(true);
    setRetryError(null);
    const result = await apiRequest(`/api/websites/${site.id}/generate`, { method: "POST" });
    setRetrying(false);
    if (result.ok) {
      setSite((s) => ({ ...s, status: "generating", generation: { ...s.generation, phase: "planning", errorCode: null } }));
      return;
    }
    const code = result.code === "forbidden" ? "email_not_verified" : startErrorCode(result.details);
    // The review step says what to fill in and leads there.
    if (code === "info_missing") return router.push(stepHref(site.id, "review"));
    setRetryError(generationErrorMessage(code, tg));
  }

  if (site.status === "generating") {
    const current = PHASES.indexOf((site.generation.phase ?? "planning") as (typeof PHASES)[number]);
    return (
      <div className="grid items-start gap-x-16 gap-y-10 pb-12 lg:grid-cols-[340px_minmax(0,1fr)]">
        <ol className="flex flex-col gap-6" aria-live="polite">
          {PHASES.map((phase, i) => {
            const state = i < current ? "done" : i === current ? "active" : "waiting";
            const detail = plan?.details[phase];
            return (
              <li key={phase} aria-current={state === "active" ? "step" : undefined} className="flex gap-3.5">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-6.5 shrink-0 items-center justify-center rounded-full",
                    state === "done" && "bg-success text-white",
                    state === "waiting" && "border-2 border-border-strong",
                  )}
                >
                  {state === "done" && <Icon name="check" />}
                  {state === "active" && <Spinner className="size-6 text-accent" />}
                </span>
                <span className="min-w-0">
                  <span className={cn("block", state === "waiting" ? "text-muted" : "font-semibold")}>{tg.phases[phase]}</span>
                  {detail && state !== "waiting" && <span className="block text-muted">{detail}</span>}
                </span>
              </li>
            );
          })}
        </ol>
        {plan && <PlanPreview plan={plan} written={current > PHASES.indexOf("writing")} t={t} />}
      </div>
    );
  }

  if (site.status === "ready" && site.hasContent && !site.generation.errorCode) {
    return (
      <div className="flex max-w-4xl flex-col gap-6 pb-12">
        <div className="overflow-hidden rounded-2xl border border-border shadow-floating">
          <SiteThumbnail websiteId={site.id} />
        </div>
        <p className="text-muted">
          {format(tg.doneText, { count: String(sections.length) })}{" "}
          {sections.map((type) => tg.sectionNames[type as keyof typeof tg.sectionNames] ?? type).join(", ")}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/editor/${site.id}`} className={buttonClasses("primary", "lg")}>
            <Icon name="edit" />
            {t.editor.edit}
          </Link>
          <Link href={`/preview/${site.id}`} className={buttonClasses("secondary", "lg")}>
            {t.preview.title}
          </Link>
          <Link href="/dashboard" className={buttonClasses("ghost", "lg")}>
            {tg.toDashboard}
          </Link>
        </div>
      </div>
    );
  }

  // Not started yet, failed (first generation), or a failed regeneration that kept the previous site.
  const failed = Boolean(site.generation.errorCode);
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      {failed && (
        <FormAlert tone="error">{`${tg.failedTitle}. ${generationErrorMessage(site.generation.errorCode, tg)}`}</FormAlert>
      )}
      {retryError && <FormAlert tone="error">{retryError}</FormAlert>}
      <div className="flex flex-wrap gap-3">
        <Button onClick={retry} loading={retrying}>
          {failed ? tg.retry : tg.generate}
        </Button>
        <Link href="/dashboard" className={buttonClasses("ghost", "md")}>
          {tg.toDashboard}
        </Link>
      </div>
    </div>
  );
}
