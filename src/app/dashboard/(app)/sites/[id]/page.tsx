import Link from "next/link";
import { FormAlert } from "@/components/auth/form-alert";
import { PlanActions } from "@/components/billing/plan-actions";
import { DeleteWebsite } from "@/components/dashboard/delete-website";
import { PublishPanel } from "@/components/dashboard/publish-panel";
import { SiteThumbnail } from "@/components/dashboard/site-thumbnail";
import { DEPLOYMENT_TONE, WEBSITE_TONE } from "@/components/dashboard/status";
import { SubscriptionNote } from "@/components/dashboard/subscription-note";
import { WebsiteSettingsForm } from "@/components/dashboard/website-settings-form";
import { BackLink } from "@/components/ui/back-link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { Meter } from "@/components/ui/meter";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { formatDateTime, untilDate } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import { siteAction } from "@/lib/site-action";
import { trialDaysFor } from "@/server/billing/billing";
import { requireUserPage } from "@/server/session";
import { getPlatformSettings } from "@/server/settings";
import { loadOwnedWebsiteOr404 } from "@/server/owned-website-page";
import { addressSuffix } from "@/server/site-url";

export default async function WebsiteSettingsPage({ params, searchParams }: PageProps<"/dashboard/sites/[id]">) {
  const { id } = await params;
  const user = await requireUserPage(`/dashboard/sites/${id}`);
  const [site, { locale, t }, settings, trialDays, { billing }] = await Promise.all([
    loadOwnedWebsiteOr404(user.id, id),
    getMessages(),
    getPlatformSettings(),
    trialDaysFor(user.id),
    searchParams,
  ]);
  const { subscription } = site;
  const unpaid = subscription?.status === "past_due";
  const periodEnd = subscription && (subscription.trialEnd && subscription.status === "trialing" ? subscription.trialEnd : subscription.currentPeriodEnd);
  const price = formatPrice(settings.subscriptionPriceMinor, settings.currency, locale);
  const action = siteAction(site, t);
  const usage = (["edit", "major_edit"] as const).map((key) => ({
    label: key === "edit" ? t.dashboard.aiEdits : t.dashboard.aiMajorEdits,
    ...site.aiUsage[key],
  }));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <BackLink href="/dashboard">{t.websiteSettings.back}</BackLink>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h1 className="min-w-0 text-[28px] leading-tight font-semibold tracking-tight break-words sm:text-[32px]">{site.businessName}</h1>
            {site.hasContent ? (
              <Badge tone={DEPLOYMENT_TONE[site.deploymentStatus]}>{t.deploymentStatus[site.deploymentStatus]}</Badge>
            ) : (
              <Badge tone={WEBSITE_TONE[site.status]}>{t.websiteStatus[site.status]}</Badge>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {site.takesBookings && (
              <Link href={`/dashboard/sites/${site.id}/bookings`} className={buttonClasses("secondary", "md")}>
                <Icon name="calendar" />
                {t.bookings.title}
              </Link>
            )}
            {site.hasContent && (
              <Link href={`/preview/${site.id}`} className={buttonClasses("secondary", "md")}>
                <Icon name="eye" />
                {t.preview.title}
              </Link>
            )}
            <Link href={action.href} className={buttonClasses("primary", "md")}>
              <Icon name={action.icon} />
              {action.label}
            </Link>
          </div>
        </div>
      </div>

      {billing === "done" &&
        (subscription && !unpaid ? (
          <FormAlert tone="success">{site.publishing.live ? t.billing.doneActive : t.billing.donePublish}</FormAlert>
        ) : (
          <p role="status" className="rounded-lg bg-warning/10 px-3 py-2.5 text-sm">
            {t.billing.donePending}
          </p>
        ))}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card id="publishing" className="scroll-mt-20 p-6">
            <h2 className="mb-4 font-semibold">{t.publishing.title}</h2>
            <PublishPanel
              websiteId={site.id}
              publishing={site.publishing}
              url={site.url}
              addressSuffix={addressSuffix()}
              ready={site.hasContent && site.status !== "generating"}
              emailVerified={user.emailVerified}
              offer={{ price, trialDays, unpaid }}
              publishedOn={site.publishing.publishedAt && formatDateTime(site.publishing.publishedAt, locale)}
              t={t}
            />
          </Card>
          <Card className="p-6">
            <h2 className="mb-6 font-semibold">{t.websiteSettings.detailsTitle}</h2>
            <WebsiteSettingsForm
              websiteId={site.id}
              initial={{ businessName: site.businessName, businessType: site.businessType, language: site.language }}
              t={t}
            />
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {site.hasContent && (
            <div className="overflow-hidden rounded-xl border border-border max-lg:hidden">
              <SiteThumbnail websiteId={site.id} />
            </div>
          )}
          <Card id="plan" className="flex scroll-mt-20 flex-col gap-5 p-6">
            <h2 className="font-semibold">{t.websiteSettings.planTitle}</h2>
            <p>
              <SubscriptionNote subscription={subscription} locale={locale} t={t} />
            </p>
            {subscription && periodEnd && (
              <PlanActions
                websiteId={site.id}
                unpaid={unpaid}
                canceling={subscription.cancelAtPeriodEnd}
                endsOn={untilDate(periodEnd, t)}
                t={t}
              />
            )}
            {usage.map((u) => (
              <Meter
                key={u.label}
                label={u.label}
                used={u.used}
                limit={u.limit}
                value={format(t.dashboard.usage, { used: String(u.used), limit: String(u.limit) })}
              />
            ))}
          </Card>
          <Card className="p-6">
            <h2 className="mb-3 font-semibold">{t.websiteSettings.dangerTitle}</h2>
            <DeleteWebsite websiteId={site.id} businessName={site.businessName} blocked={subscription !== null && !subscription.cancelAtPeriodEnd} t={t} />
          </Card>
        </div>
      </div>
    </div>
  );
}
