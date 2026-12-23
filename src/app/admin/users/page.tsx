import type { Metadata } from "next";
import { DataTable } from "@/components/admin/data-table";
import { ListControls, Pagination } from "@/components/admin/list-controls";
import { PageTitle, TextLink } from "@/components/admin/parts";
import { UserBadges } from "@/components/admin/user-badges";
import { getMessages } from "@/i18n/server";
import { formatDate } from "@/lib/format-date";
import { listParams } from "@/server/admin/list";
import { listUsers, USER_FILTERS } from "@/server/admin/users";
import { requireAdminPage } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.admin.users.title} – ${t.common.appName}` };
}

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  await requireAdminPage("/admin/users");
  const params = listParams(await searchParams, USER_FILTERS);
  const [{ locale, t }, users] = await Promise.all([getMessages(), listUsers(params)]);
  const tu = t.admin.users;
  const list = { path: "/admin/users", q: params.q, filter: params.filter };

  return (
    <>
      <PageTitle>{tu.title}</PageTitle>
      <ListControls {...list} filters={tu.filters} searchHint={tu.searchHint} t={t} />
      <DataTable
        label={tu.title}
        rows={users.rows}
        rowKey={(u) => u.id}
        empty={t.admin.none}
        columns={[
          {
            label: tu.columns.user,
            cell: (u) => (
              <>
                <TextLink href={`/admin/users/${u.id}`} className="font-medium">
                  {u.name || u.email}
                </TextLink>
                {u.name && <p className="text-sm break-all text-muted">{u.email}</p>}
              </>
            ),
          },
          { label: tu.columns.status, cell: (u) => <UserBadges user={u} t={t} className="max-md:justify-end" /> },
          { label: tu.columns.websites, cell: (u) => u.websites, numeric: true },
          { label: tu.columns.joined, cell: (u) => formatDate(u.createdAt, locale), numeric: true },
        ]}
      />
      <Pagination {...list} {...users} t={t} />
    </>
  );
}
