import type { Metadata } from "next";
import { DataTable } from "@/components/admin/data-table";
import { Pagination } from "@/components/admin/list-controls";
import { PageTitle, TextLink } from "@/components/admin/parts";
import { getMessages } from "@/i18n/server";
import type { Locale, Messages } from "@/i18n/types";
import { formatDateTime } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import { listAuditLog, type AuditRow } from "@/server/admin/audit";
import { listParams } from "@/server/admin/list";
import { requireAdminPage } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.admin.log.title} – ${t.common.appName}` };
}

export default async function LogPage({ searchParams }: PageProps<"/admin/log">) {
  await requireAdminPage("/admin/log");
  const { page } = listParams(await searchParams, ["all"]);
  const [{ locale, t }, log] = await Promise.all([getMessages(), listAuditLog(page)]);
  const tl = t.admin.log;

  return (
    <>
      <PageTitle text={tl.text}>{tl.title}</PageTitle>
      <DataTable
        label={tl.title}
        rows={log.rows}
        rowKey={(r) => r.id}
        empty={tl.none}
        columns={[
          {
            label: tl.columns.action,
            cell: (r) => (
              <>
                <p className="font-medium">{tl.actions[r.action]}</p>
                <Target row={r} />
                {r.changes.map((change) => (
                  <p key={change.field} className="text-sm text-muted">
                    {settingLabel(change.field, t)}: {settingText(change.field, change.from, locale, t)} → {settingText(change.field, change.to, locale, t)}
                  </p>
                ))}
              </>
            ),
          },
          { label: tl.columns.admin, cell: (r) => <span className="break-all">{adminName(r, t)}</span> },
          { label: tl.columns.date, cell: (r) => formatDateTime(r.createdAt, locale), numeric: true },
        ]}
      />
      <Pagination path="/admin/log" {...log} t={t} />
    </>
  );
}

function adminName(row: AuditRow, t: Messages): string {
  if (row.adminEmail) return row.adminEmail;
  return row.byCommandLine ? t.admin.log.commandLine : t.admin.deleted;
}

function Target({ row }: { row: AuditRow }) {
  const area = row.action.startsWith("website_") ? "websites" : row.action.startsWith("template_") || !row.targetId ? null : "users";
  if (!area) return row.targetLabel ? <p className="text-sm break-all">{row.targetLabel}</p> : null;
  return (
    <TextLink href={`/admin/${area}/${row.targetId}`} className="text-sm break-all">
      {row.targetLabel}
    </TextLink>
  );
}

function settingLabel(field: string, t: Messages): string {
  if (field === "email") return t.auth.email;
  const fields: Record<string, { label: string }> = t.admin.settings.fields;
  return fields[field]?.label ?? field;
}

/** A stored setting as the settings page shows it. */
function settingText(field: string, value: string, locale: Locale, t: Messages): string {
  if (field === "subscriptionPriceMinor") return formatPrice(Number(value), "GEL", locale);
  if (field === "disabledFeatures") {
    const names: Record<string, { name: string }> = t.wizard.featureNames;
    return value ? value.split(", ").map((f) => names[f]?.name ?? f).join(", ") : t.admin.log.empty;
  }
  const options: Record<string, string> = { ...t.admin.settings.models, ...t.admin.settings.efforts };
  return options[value] ?? value;
}
