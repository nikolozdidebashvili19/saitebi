import type { Metadata } from "next";
import { ChangeEmail } from "@/components/admin/change-email";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { Facts, PageTitle, Section } from "@/components/admin/parts";
import { UserBadges } from "@/components/admin/user-badges";
import { WebsitesTable } from "@/components/admin/websites-table";
import { BackLink } from "@/components/ui/back-link";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { formatDate } from "@/lib/format-date";
import { formatUsd } from "@/lib/format-price";
import { getUsageTotals } from "@/server/admin/ai-usage";
import { or404 } from "@/server/admin/or-404";
import { getAdminUser } from "@/server/admin/users";
import { websitesOfUser } from "@/server/admin/websites";
import { requireAdminPage } from "@/server/session";
import { toObjectId } from "@/server/websites";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.admin.users.title} – ${t.common.appName}` };
}

export default async function UserPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const admin = await requireAdminPage(`/admin/users/${id}`);
  const user = await or404(getAdminUser(id));
  const [{ locale, t }, sites, ai] = await Promise.all([getMessages(), websitesOfUser(id), getUsageTotals({ userId: toObjectId(id) })]);
  const tu = t.admin.users;
  const name = user.name || user.email;
  const action = (key: "suspend" | "restore" | "grant" | "revoke") => ({
    label: tu[key],
    title: format(tu[`${key}Title`], { name }),
    text: tu[`${key}Text`],
    url: `/api/admin/users/${id}`,
    t,
  });

  return (
    <>
      <div className="flex flex-col gap-4">
        <BackLink href="/admin/users">{tu.title}</BackLink>
        <PageTitle>{name}</PageTitle>
        <UserBadges user={user} t={t} />
      </div>
      <Facts
        items={[
          { label: t.auth.email, value: <span className="break-all">{user.email}</span> },
          { label: tu.columns.joined, value: formatDate(user.createdAt, locale) },
          { label: tu.trial, value: user.trialUsedAt ? format(tu.trialUsed, { date: formatDate(user.trialUsedAt, locale) }) : tu.trialUnused },
          { label: tu.aiMonth, value: format(tu.aiMonthValue, { requests: String(ai.requests), cost: formatUsd(ai.costMicroUsd, locale) }) },
        ]}
      />
      <Section title={tu.websitesTitle}>
        <WebsitesTable sites={sites} empty={tu.noWebsites} locale={locale} t={t} />
      </Section>
      {user.role !== "admin" && (
        <Section title={tu.emailTitle} text={tu.emailText}>
          <ChangeEmail key={user.email} userId={id} name={name} t={t} />
        </Section>
      )}
      <Section title={tu.accessTitle} text={user.id === admin.id ? tu.own : undefined}>
        {user.id !== admin.id && (
          <div className="flex flex-wrap gap-3">
            {user.role === "admin" ? <ConfirmAction {...action("revoke")} body={{ role: "user" }} danger /> : <ConfirmAction {...action("grant")} body={{ role: "admin" }} />}
            {user.suspended ? <ConfirmAction {...action("restore")} body={{ status: "active" }} /> : <ConfirmAction {...action("suspend")} body={{ status: "suspended" }} danger />}
          </div>
        )}
      </Section>
    </>
  );
}
