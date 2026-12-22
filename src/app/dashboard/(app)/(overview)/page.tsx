import Link from "next/link";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { WebsiteCard } from "@/components/dashboard/website-card";
import { BlockArt } from "@/components/ui/block-art";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/state";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { formatPrice } from "@/lib/format-price";
import { requireUserPage } from "@/server/session";
import { getPlatformSettings } from "@/server/settings";
import { listWebsiteSummaries } from "@/server/website-dto";

export default async function DashboardPage() {
  const user = await requireUserPage("/dashboard");
  const [{ locale, t }, sites, settings] = await Promise.all([getMessages(), listWebsiteSummaries(user.id), getPlatformSettings()]);
  const price = formatPrice(settings.subscriptionPriceMinor, settings.currency, locale);

  const newWebsite = (
    <Link href="/dashboard/new" className={buttonClasses("primary", "md")}>
      <Icon name="plus" />
      {t.dashboard.newWebsite}
    </Link>
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{t.dashboard.title}</h1>
        {sites.length > 0 && newWebsite}
      </div>

      {!user.emailVerified && <VerifyEmailBanner email={user.email} t={t.verify} errors={t.authErrors} />}

      {sites.length === 0 ? (
        <EmptyState icon="website" title={t.dashboard.emptyTitle} description={t.dashboard.emptyText} action={newWebsite} />
      ) : (
        <ul className="flex flex-col gap-5">
          {sites.map((site) => (
            <li key={site.id}>
              <WebsiteCard site={site} locale={locale} t={t} />
            </li>
          ))}
          <li>
            <Link
              href="/dashboard/new"
              className="flex items-center gap-6 rounded-2xl border border-dashed border-border-strong p-5 transition-colors duration-150 hover:border-accent hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-7"
            >
              <BlockArt className="w-16 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{t.dashboard.another}</span>
                <span className="block text-muted">{format(t.dashboard.anotherText, { price })}</span>
              </span>
              <Icon name="plus" className="size-5 shrink-0 text-accent" />
            </Link>
          </li>
        </ul>
      )}
    </>
  );
}
