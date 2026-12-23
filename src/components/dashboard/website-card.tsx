import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { BlockArt } from "@/components/ui/block-art";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Meter } from "@/components/ui/meter";
import { format } from "@/i18n/format";
import type { Locale, Messages } from "@/i18n/types";
import { siteAction } from "@/lib/site-action";
import { resumeStep, stepHref, WIZARD_STEPS } from "@/lib/wizard";
import type { WebsiteSummary } from "@/server/website-dto";
import { SiteThumbnail } from "./site-thumbnail";
import { DEPLOYMENT_TONE, WEBSITE_TONE } from "./status";
import { SubscriptionNote } from "./subscription-note";

interface CardProps {
  site: WebsiteSummary;
  locale: Locale;
  t: Messages;
}

export function WebsiteCard(props: CardProps) {
  return props.site.hasContent ? <FinishedCard {...props} /> : <DraftCard {...props} />;
}

const CARD = "flex flex-col overflow-hidden rounded-2xl border border-border bg-surface";

function FinishedCard({ site, locale, t }: CardProps) {
  const td = t.dashboard;
  const action = siteAction(site, t);
  const usage = [
    { label: td.aiEdits, ...site.aiUsage.edit },
    { label: td.aiMajorEdits, ...site.aiUsage.major_edit },
  ];
  return (
    <article className={`${CARD} xl:min-h-100 xl:flex-row`}>
      <Link href={action.href} tabIndex={-1} aria-hidden className="block shrink-0 border-border max-xl:border-b xl:w-[49%] xl:border-r">
        <SiteThumbnail websiteId={site.id} className="aspect-[16/10] xl:aspect-auto xl:h-full" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h2 className="min-w-0 text-[22px] leading-tight font-semibold break-words">{site.businessName}</h2>
          <Badge tone={DEPLOYMENT_TONE[site.deploymentStatus]}>{t.deploymentStatus[site.deploymentStatus]}</Badge>
        </div>
        {site.url && (
          <a href={site.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex max-w-full items-center gap-2 self-start text-accent-hover underline underline-offset-3 hover:text-accent">
            <span className="truncate">{site.url.replace(/^https?:\/\//, "")}</span>
            <Icon name="external" />
          </a>
        )}

        <div className="mt-6 rounded-xl bg-subtle px-4 py-3">
          <p>
            <SubscriptionNote subscription={site.subscription} locale={locale} t={t} />
          </p>
          <Link href="/dashboard/subscriptions" className="text-accent-hover underline underline-offset-3 hover:text-accent">
            {td.manageSubscription}
          </Link>
        </div>

        <div className="mt-6 mb-8 grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          {usage.map((u) => (
            <Meter key={u.label} label={u.label} used={u.used} limit={u.limit} value={format(td.usage, { used: String(u.used), limit: String(u.limit) })} />
          ))}
        </div>

        <div className="mt-auto flex flex-wrap gap-2">
          <Link href={action.href} className={buttonClasses("primary", "md")}>
            {action.label}
          </Link>
          {site.takesBookings && (
            <Link href={`/dashboard/sites/${site.id}/bookings`} className={buttonClasses("secondary", "md")}>
              {t.bookings.title}
            </Link>
          )}
          <Link href={stepHref(site.id, "photos")} className={buttonClasses("secondary", "md")}>
            <Icon name="image" className="size-5" />
            {td.photos}
          </Link>
          <SettingsLink id={site.id} label={td.settings} />
        </div>
      </div>
    </article>
  );
}

function DraftCard({ site, t }: CardProps) {
  const action = siteAction(site, t);
  const unfinished = site.wizardStep < WIZARD_STEPS.length && site.status !== "generating";
  return (
    <article className={`${CARD} sm:flex-row`}>
      <div className="flex shrink-0 items-center justify-center bg-accent-soft py-8 sm:w-55">
        <BlockArt />
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-5 p-5 sm:p-7">
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h2 className="min-w-0 text-lg leading-tight font-semibold break-words">{site.businessName}</h2>
            <Badge tone={WEBSITE_TONE[site.status]}>{t.websiteStatus[site.status]}</Badge>
          </div>
          {unfinished && (
            <p className="mt-1.5 text-muted">{format(t.dashboard.nextStep, { step: t.wizard.steps[resumeStep(site.wizardStep)].label })}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Link href={action.href} className={buttonClasses("secondary", "md")}>
            {action.label}
          </Link>
          <SettingsLink id={site.id} label={t.dashboard.settings} />
        </div>
      </div>
    </article>
  );
}

function SettingsLink({ id, label }: { id: string; label: string }) {
  return (
    <Link href={`/dashboard/sites/${id}`} aria-label={label} title={label} className={buttonClasses("secondary", "md")}>
      <Icon name="settings" className="size-5" />
    </Link>
  );
}
