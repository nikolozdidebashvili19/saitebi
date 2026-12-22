import type { Messages } from "@/i18n/types";
import type { SectionType, Theme } from "@/lib/site/content-schema";
import { cn } from "@/lib/cn";
import { SITE_FONT_VARIABLES } from "@/site/fonts";
import { themeStyle } from "@/site/theme";

export interface GenerationPlan {
  name: string;
  theme: Theme;
  coverUrl: string | null;
  /** Sections between the banner and the footer. */
  sections: SectionType[];
  /** The owner's own items, with formatted prices, for the section that lists them. */
  sample: { section: SectionType; items: { id: string; name: string; price: string }[] } | null;
  /** What each phase works with. */
  details: Partial<Record<"planning" | "writing" | "assembling" | "saving", string>>;
}

/** The website's outline while it is generated: only what the owner entered, no invented text. */
export function PlanPreview({ plan, written, t }: { plan: GenerationPlan; written: boolean; t: Messages }) {
  const names = t.generation.sectionNames;
  const sample = plan.sample && plan.sections.includes(plan.sample.section) ? plan.sample : null;
  const rest = plan.sections.filter((s) => s !== sample?.section);

  return (
    <div aria-hidden className={cn(SITE_FONT_VARIABLES, "flex flex-col gap-3.5 rounded-2xl bg-subtle p-4 sm:p-6")} style={themeStyle(plan.theme)}>
      <div
        className="flex min-h-48 overflow-hidden rounded-xl max-sm:flex-col"
        style={{ background: "var(--site-primary)", color: "var(--site-primary-text)" }}
      >
        <p
          className="flex min-w-0 flex-1 items-center p-6 text-3xl leading-tight font-semibold break-words sm:p-8 sm:text-4xl"
          style={{ fontFamily: "var(--site-heading-font)", fontStretch: "var(--site-heading-stretch)" }}
        >
          <span className="min-w-0">{plan.name}</span>
        </p>
        {plan.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- already-optimized storage image
          <img src={plan.coverUrl} alt="" className="h-48 object-cover sm:h-auto sm:w-1/2" />
        )}
      </div>
      {sample && (
        <div className={cn("rounded-xl bg-surface p-5", written ? "ring-1 ring-border" : "ring-2 ring-accent")}>
          <p className="mb-1 text-lg font-semibold">{names[sample.section]}</p>
          <ul>
            {sample.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 border-b border-border py-2.5 last:border-b-0">
                <span className="min-w-0 break-words">{item.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">{item.price}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="grid gap-3.5 sm:grid-cols-2">
        {rest.map((section) => (
          <div
            key={section}
            className={cn("flex min-h-19 items-center justify-center rounded-xl border px-4 text-center", written ? "border-border bg-surface" : "border-dashed border-border-strong text-muted")}
          >
            {names[section]}
          </div>
        ))}
      </div>
    </div>
  );
}
