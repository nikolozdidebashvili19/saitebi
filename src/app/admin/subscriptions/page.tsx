import type { Metadata } from "next";
import { DataTable } from "@/components/admin/data-table";
import { ListControls, Pagination } from "@/components/admin/list-controls";
import { OwnerLink, PageTitle, Stats, TextLink } from "@/components/admin/parts";
import { SUBSCRIPTION_TONE } from "@/components/dashboard/status";
import { Badge } from "@/components/ui/badge";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { formatDate } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import { listParams } from "@/server/admin/list";
import { getSubscriptionStats, listSubscriptions, SUBSCRIPTION_FILTERS, type AdminSubscription } from "@/server/admin/subscriptions";
import { requireAdminPage } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.admin.subscriptions.title} – ${t.common.appName}` };
}

export default async function SubscriptionsPage({ searchParams }: PageProps<"/admin/subscriptions">) {
  await requireAdminPage("/admin/subscriptions");
  const { filter, page } = listParams(await searchParams, SUBSCRIPTION_FILTERS);
  const [{ locale, t }, subs, stats] = await Promise.all([getMessages(), listSubscriptions(filter, page), getSubscriptionStats()]);
  const ts = t.admin.subscriptions;
  const list = { path: "/admin/subscriptions", filter };
  const dateNote = (sub: AdminSubscription) => {
    if (!sub.date || sub.status === "incomplete") return "–";
    return format(sub.cancelAtPeriodEnd ? ts.dates.ends : ts.dates[sub.status], { date: formatDate(sub.date, locale) });
  };

  return (
    <>
      <PageTitle>{ts.title}</PageTitle>
      <Stats
        items={[
          { label: ts.mrr, value: stats.mrr.map((m) => formatPrice(m.minor, m.currency, locale)).join(" + ") || formatPrice(0, "GEL", locale), hint: ts.mrrHint },
          { label: ts.filters.active, value: String(stats.counts.active) },
          { label: ts.filters.trialing, value: String(stats.counts.trialing) },
          { label: ts.filters.past_due, value: String(stats.counts.past_due) },
          { label: ts.filters.ended, value: String(stats.counts.ended) },
        ]}
      />
      <ListControls {...list} filters={ts.filters} t={t} />
      <DataTable
        label={ts.title}
        rows={subs.rows}
        rowKey={(s) => s.id}
        empty={t.admin.none}
        columns={[
          {
            label: ts.columns.website,
            cell: (s) =>
              s.website ? (
                <TextLink href={`/admin/websites/${s.website.id}`} className="font-medium">
                  {s.website.name}
                </TextLink>
              ) : (
                <span className="text-muted">{t.admin.deleted}</span>
              ),
          },
          { label: ts.columns.owner, cell: (s) => <OwnerLink owner={s.owner} deleted={t.admin.deleted} /> },
          { label: ts.columns.status, cell: (s) => <Badge tone={SUBSCRIPTION_TONE[s.status]}>{t.subscriptionStatus[s.status]}</Badge> },
          { label: ts.columns.price, cell: (s) => formatPrice(s.priceMinor, s.currency, locale), numeric: true },
          { label: ts.columns.date, cell: dateNote },
        ]}
      />
      <Pagination {...list} {...subs} t={t} />
    </>
  );
}
