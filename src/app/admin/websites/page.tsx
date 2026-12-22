import type { Metadata } from "next";
import { ListControls, Pagination } from "@/components/admin/list-controls";
import { PageTitle } from "@/components/admin/parts";
import { WebsitesTable } from "@/components/admin/websites-table";
import { getMessages } from "@/i18n/server";
import { listParams } from "@/server/admin/list";
import { listAllWebsites, WEBSITE_FILTERS } from "@/server/admin/websites";
import { requireAdminPage } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.admin.websites.title} – ${t.common.appName}` };
}

export default async function WebsitesPage({ searchParams }: PageProps<"/admin/websites">) {
  await requireAdminPage("/admin/websites");
  const params = listParams(await searchParams, WEBSITE_FILTERS);
  const [{ locale, t }, sites] = await Promise.all([getMessages(), listAllWebsites(params)]);
  const tw = t.admin.websites;
  const list = { path: "/admin/websites", q: params.q, filter: params.filter };

  return (
    <>
      <PageTitle>{tw.title}</PageTitle>
      <ListControls {...list} filters={tw.filters} searchHint={tw.searchHint} t={t} />
      <WebsitesTable sites={sites.rows} showOwner empty={t.admin.none} locale={locale} t={t} />
      <Pagination {...list} {...sites} t={t} />
    </>
  );
}
