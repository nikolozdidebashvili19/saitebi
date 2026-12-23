import type { Metadata } from "next";
import Link from "next/link";
import { SiteThumbnail } from "@/components/dashboard/site-thumbnail";
import { SUBSCRIPTION_TONE } from "@/components/dashboard/status";
import { SubscriptionNote } from "@/components/dashboard/subscription-note";
import { Badge } from "@/components/ui/badge";
import { BlockArt } from "@/components/ui/block-art";
import { buttonClasses } from "@/components/ui/button";
import { Meter } from "@/components/ui/meter";
import { EmptyState } from "@/components/ui/state";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { requireUserPage } from "@/server/session";
import { listWebsiteSummaries } from "@/server/website-dto";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.subscriptions.title} – ${t.common.appName}` };
}

export default async function SubscriptionsPage() {
  const user = await requireUserPage("/dashboard/subscriptions");
  const [{ locale, t }, sites] = await Promise.all([getMessages(), listWebsiteSummaries(user.id)]);
  const ts = t.subscriptions;

  const usage = ({ used, limit }: { used: number; limit: number }) => format(t.dashboard.usage, { used: String(used), limit: String(limit) });

  return (
    <>
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{ts.title}</h1>
        <p className="mt-2 text-muted">{ts.text}</p>
      </div>
      {sites.length === 0 ? (
        <EmptyState icon="card" title={t.dashboard.emptyTitle} description={ts.none} />
      ) : (
        <ul className="flex flex-col gap-5">
          {sites.map((site) => (
            <li key={site.id} className="flex overflow-hidden rounded-2xl border border-border max-md:flex-col">
              {site.hasContent ? (
                <SiteThumbnail websiteId={site.id} className="aspect-[16/10] shrink-0 md:w-80" />
              ) : (
                <div className="flex shrink-0 items-center justify-center bg-accent-soft py-8 md:w-80">
                  <BlockArt />
                </div>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-6 p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 basis-60">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                      <h2 className="min-w-0 text-lg leading-tight font-semibold break-words">{site.businessName}</h2>
                      {site.subscription && <Badge tone={SUBSCRIPTION_TONE[site.subscription.status]}>{t.subscriptionStatus[site.subscription.status]}</Badge>}
                    </div>
                    <p className="mt-2 text-muted">
                      <SubscriptionNote subscription={site.subscription} locale={locale} t={t} />
                    </p>
                  </div>
                  {site.subscription ? (
                    <Link href={`/dashboard/sites/${site.id}#plan`} className={buttonClasses("secondary", "md")}>
                      {t.dashboard.manageSubscription}
                    </Link>
                  ) : (
                    site.hasContent && (
                      <Link href={`/dashboard/sites/${site.id}#publishing`} className={buttonClasses("primary", "md")}>
                        {t.billing.subscribe}
                      </Link>
                    )
                  )}
                </div>
                <div className="mt-auto grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  <Meter label={t.dashboard.aiEdits} {...site.aiUsage.edit} value={usage(site.aiUsage.edit)} />
                  <Meter label={t.dashboard.aiMajorEdits} {...site.aiUsage.major_edit} value={usage(site.aiUsage.major_edit)} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
