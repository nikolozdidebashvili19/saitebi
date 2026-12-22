import type { Metadata } from "next";
import Link from "next/link";
import { DataTable, type Column } from "@/components/admin/data-table";
import { OwnerLink, PageTitle, Section, Stats, TextLink } from "@/components/admin/parts";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Meter } from "@/components/ui/meter";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { formatUsd } from "@/lib/format-price";
import { shiftPeriod, usagePeriod } from "@/lib/period";
import { getAiReport, type UsageTotals } from "@/server/admin/ai-usage";
import { requireAdminPage } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.admin.ai.title} – ${t.common.appName}` };
}

export default async function AiUsagePage({ searchParams }: PageProps<"/admin/ai">) {
  await requireAdminPage("/admin/ai");
  const current = usagePeriod();
  const { month } = await searchParams;
  const period = typeof month === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(month) && month < current ? month : current;
  const [{ locale, t }, report] = await Promise.all([getMessages(), getAiReport(period)]);
  const ta = t.admin.ai;
  const usd = (micro: number) => formatUsd(micro, locale);
  const capMicroUsd = report.spendCapUsd * 1_000_000;
  const allowanceNames = { edit: t.dashboard.aiEdits, major_edit: t.dashboard.aiMajorEdits };
  const monthLink = (to: string, label: string, icon: "arrow-left" | "arrow-right") => (
    <Link href={to === current ? "/admin/ai" : `/admin/ai?month=${to}`} aria-label={label} title={label} className={buttonClasses("secondary", "icon")}>
      <Icon name={icon} className="size-5" />
    </Link>
  );
  const totals: Column<UsageTotals>[] = [
    { label: ta.requests, cell: (r) => r.requests, numeric: true },
    { label: ta.failed, cell: (r) => r.failed, numeric: true },
    { label: ta.cost, cell: (r) => usd(r.costMicroUsd), numeric: true },
  ];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle text={ta.note}>{ta.title}</PageTitle>
        <div className="flex items-center gap-3">
          {monthLink(shiftPeriod(period, -1), t.admin.previous, "arrow-left")}
          <span className="min-w-32 text-center font-medium">
            {t.calendar.months[Number(period.slice(5)) - 1]} {period.slice(0, 4)}
          </span>
          {period < current && monthLink(shiftPeriod(period, 1), t.admin.next, "arrow-right")}
        </div>
      </div>
      <Stats
        items={[
          { label: ta.requests, value: String(report.requests) },
          { label: ta.failed, value: String(report.failed) },
          { label: ta.cost, value: usd(report.costMicroUsd) },
          { label: ta.average, value: usd(report.websites ? report.costMicroUsd / report.websites : 0) },
        ]}
      />
      {report.nearLimit && (
        <>
          <Meter
            label={ta.cap}
            used={report.costMicroUsd}
            limit={capMicroUsd}
            value={format(ta.capValue, { cost: usd(report.costMicroUsd), cap: usd(capMicroUsd) })}
          />
          <Section title={ta.nearTitle} text={ta.nearText}>
            <DataTable
              label={ta.nearTitle}
              rows={report.nearLimit}
              rowKey={(r) => r.website.id + r.operation}
              empty={ta.nearNone}
              columns={[
                { label: ta.columns.website, cell: (r) => <TextLink href={`/admin/websites/${r.website.id}`} className="font-medium">{r.website.name}</TextLink> },
                { label: ta.columns.owner, cell: (r) => <OwnerLink owner={r.owner} deleted={t.admin.deleted} /> },
                { label: ta.columns.allowance, cell: (r) => allowanceNames[r.operation] },
                { label: ta.columns.used, cell: (r) => format(t.dashboard.usage, { used: String(r.used), limit: String(r.limit) }), numeric: true },
              ]}
            />
          </Section>
        </>
      )}
      <Section title={ta.bySite}>
        <DataTable
          label={ta.bySite}
          rows={report.bySite}
          rowKey={(r) => r.website.id}
          empty={ta.none}
          columns={[
            {
              label: ta.columns.website,
              cell: (r) =>
                r.website.name === null ? (
                  <span className="text-muted">{t.admin.deleted}</span>
                ) : (
                  <TextLink href={`/admin/websites/${r.website.id}`} className="font-medium">
                    {r.website.name}
                  </TextLink>
                ),
            },
            { label: ta.columns.owner, cell: (r) => <OwnerLink owner={r.owner} deleted={t.admin.deleted} /> },
            ...totals,
          ]}
        />
      </Section>
      <Section title={ta.byUser}>
        <DataTable
          label={ta.byUser}
          rows={report.byUser}
          rowKey={(r) => r.userId}
          empty={ta.none}
          columns={[
            { label: ta.columns.user, cell: (r) => <OwnerLink owner={r.email === null ? null : { id: r.userId, email: r.email }} deleted={t.admin.deleted} /> },
            ...totals,
          ]}
        />
      </Section>
    </>
  );
}
