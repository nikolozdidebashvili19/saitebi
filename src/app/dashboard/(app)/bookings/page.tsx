import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DEPLOYMENT_TONE } from "@/components/dashboard/status";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/state";
import { getMessages } from "@/i18n/server";
import { requireUserPage } from "@/server/session";
import { listWebsiteSummaries } from "@/server/website-dto";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.bookings.title} – ${t.common.appName}` };
}

/** Each website keeps its own bookings: this opens the only one, or lets the owner choose. */
export default async function AllBookingsPage() {
  const user = await requireUserPage("/dashboard/bookings");
  const [{ t }, all] = await Promise.all([getMessages(), listWebsiteSummaries(user.id)]);
  const sites = all.filter((site) => site.takesBookings);
  if (sites.length === 1) redirect(`/dashboard/sites/${sites[0].id}/bookings`);
  const tb = t.bookings;

  return (
    <>
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{tb.title}</h1>
        {sites.length > 0 && <p className="mt-2 text-muted">{tb.chooseText}</p>}
      </div>
      {sites.length === 0 ? (
        <EmptyState
          icon="calendar"
          title={tb.noSitesTitle}
          description={tb.noSitesText}
          action={
            <Link href="/dashboard" className={buttonClasses("primary", "md")}>
              {t.dashboard.nav.websites}
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
          {sites.map((site) => (
            <li key={site.id}>
              <Link
                href={`/dashboard/sites/${site.id}/bookings`}
                className="flex min-h-16 items-center gap-3 px-5 py-4 transition-colors duration-150 hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
                  <span className="min-w-0 font-semibold break-words">{site.businessName}</span>
                  <Badge tone={DEPLOYMENT_TONE[site.deploymentStatus]}>{t.deploymentStatus[site.deploymentStatus]}</Badge>
                </span>
                <Icon name="chevron-right" className="ml-auto size-5 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
