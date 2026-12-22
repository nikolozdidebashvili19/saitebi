import type { Metadata } from "next";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Facts, OwnerLink, PageTitle, Section } from "@/components/admin/parts";
import { DeploymentBadge, WebsiteSubscriptionBadge } from "@/components/admin/websites-table";
import { WEBSITE_TONE } from "@/components/dashboard/status";
import { BackLink } from "@/components/ui/back-link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { formatDate, formatDateTime } from "@/lib/format-date";
import { formatUsd } from "@/lib/format-price";
import { getUsageTotals } from "@/server/admin/ai-usage";
import { or404 } from "@/server/admin/or-404";
import { getAdminWebsite } from "@/server/admin/websites";
import { requireAdminPage } from "@/server/session";
import { toObjectId } from "@/server/websites";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.admin.websites.title} – ${t.common.appName}` };
}

export default async function WebsitePage({ params }: PageProps<"/admin/websites/[id]">) {
  const { id } = await params;
  await requireAdminPage(`/admin/websites/${id}`);
  const site = await or404(getAdminWebsite(id));
  const [{ locale, t }, ai] = await Promise.all([getMessages(), getUsageTotals({ websiteId: toObjectId(id) })]);
  const tw = t.admin.websites;
  const action = (key: "suspend" | "restore" | "unpublish") => ({
    label: tw[key],
    title: format(tw[`${key}Title`], { name: site.businessName }),
    text: tw[`${key}Text`],
    url: `/api/admin/websites/${id}`,
    body: { action: key },
    t,
  });

  return (
    <>
      <div className="flex flex-col gap-4">
        <BackLink href="/admin/websites">{tw.title}</BackLink>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <PageTitle>{site.businessName}</PageTitle>
          {site.online && site.url && (
            <a href={site.url} target="_blank" rel="noreferrer" className={buttonClasses("secondary", "md")}>
              {t.admin.open}
              <Icon name="external" />
            </a>
          )}
        </div>
      </div>
      <Facts
        items={[
          { label: tw.columns.owner, value: <OwnerLink owner={site.owner} deleted={t.admin.deleted} /> },
          { label: tw.type, value: t.businessTypes[site.businessType].name },
          { label: tw.columns.deployment, value: <DeploymentBadge site={site} t={t} /> },
          { label: tw.columns.subscription, value: <WebsiteSubscriptionBadge site={site} t={t} /> },
          { label: tw.content, value: <Badge tone={WEBSITE_TONE[site.status]}>{t.websiteStatus[site.status]}</Badge> },
          { label: tw.address, value: site.url && <span className="break-all">{site.url.replace(/^https?:\/\//, "")}</span> },
          { label: tw.publishedAt, value: site.publishedAt && formatDateTime(site.publishedAt, locale) },
          { label: tw.columns.created, value: formatDate(site.createdAt, locale) },
          { label: tw.phone, value: site.phone },
          { label: tw.location, value: site.address },
          { label: t.admin.users.aiMonth, value: format(t.admin.users.aiMonthValue, { requests: String(ai.requests), cost: formatUsd(ai.costMicroUsd, locale) }) },
        ]}
      />
      <Section title={tw.visibilityTitle}>
        <div className="flex flex-wrap gap-3">
          {site.deployment === "suspended" ? (
            <ConfirmAction {...action("restore")} />
          ) : (
            <>
              {site.deployment === "published" && <ConfirmAction {...action("unpublish")} danger />}
              <ConfirmAction {...action("suspend")} danger />
            </>
          )}
        </div>
      </Section>
    </>
  );
}
