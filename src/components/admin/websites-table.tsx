import { DEPLOYMENT_TONE, SUBSCRIPTION_TONE } from "@/components/dashboard/status";
import { Badge } from "@/components/ui/badge";
import type { Locale, Messages } from "@/i18n/types";
import { formatDate } from "@/lib/format-date";
import type { AdminWebsite } from "@/server/admin/websites";
import { DataTable, type Column } from "./data-table";
import { OwnerLink, TextLink } from "./parts";

/** Publishing state as visitors experience it: a published site without a subscription is not shown. */
export function DeploymentBadge({ site, t }: { site: AdminWebsite; t: Messages }) {
  if (site.deployment === "published" && !site.online) return <Badge tone="warning">{t.admin.websites.offline}</Badge>;
  return <Badge tone={DEPLOYMENT_TONE[site.deployment]}>{t.deploymentStatus[site.deployment]}</Badge>;
}

export function WebsiteSubscriptionBadge({ site, t }: { site: AdminWebsite; t: Messages }) {
  if (!site.subscription) return <span className="text-muted">{t.admin.websites.noSubscription}</span>;
  return <Badge tone={SUBSCRIPTION_TONE[site.subscription]}>{t.subscriptionStatus[site.subscription]}</Badge>;
}

export function WebsitesTable({ sites, showOwner, empty, locale, t }: {
  sites: AdminWebsite[];
  showOwner?: boolean;
  empty: string;
  locale: Locale;
  t: Messages;
}) {
  const tw = t.admin.websites;
  const owner: Column<AdminWebsite> = { label: tw.columns.owner, cell: (s) => <OwnerLink owner={s.owner} deleted={t.admin.deleted} /> };
  return (
    <DataTable
      label={tw.title}
      rows={sites}
      rowKey={(s) => s.id}
      empty={empty}
      columns={[
        {
          label: tw.columns.website,
          cell: (s) => (
            <>
              <TextLink href={`/admin/websites/${s.id}`} className="font-medium">
                {s.businessName}
              </TextLink>
              <p className="text-sm text-muted">{t.businessTypes[s.businessType].name}</p>
            </>
          ),
        },
        ...(showOwner ? [owner] : []),
        { label: tw.columns.deployment, cell: (s) => <DeploymentBadge site={s} t={t} /> },
        { label: tw.columns.subscription, cell: (s) => <WebsiteSubscriptionBadge site={s} t={t} /> },
        { label: tw.columns.created, cell: (s) => formatDate(s.createdAt, locale), numeric: true },
      ]}
    />
  );
}
