import type { Metadata } from "next";
import { Pagination } from "@/components/admin/list-controls";
import { MessageList } from "@/components/dashboard/message-list";
import { EmptyState } from "@/components/ui/state";
import { getMessages } from "@/i18n/server";
import { formatDateTime } from "@/lib/format-date";
import { listParams } from "@/server/admin/list";
import { requireUserPage } from "@/server/session";
import { listOwnerMessages } from "@/server/site-messages";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.inbox.title} – ${t.common.appName}` };
}

/** What customers sent through the forms on all of the owner's websites, newest first. */
export default async function MessagesPage({ searchParams }: PageProps<"/dashboard/messages">) {
  const user = await requireUserPage("/dashboard/messages");
  const { page } = listParams(await searchParams, ["all"]);
  const [{ locale, t }, { rows, ...info }] = await Promise.all([getMessages(), listOwnerMessages(user.id, page)]);

  return (
    <>
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{t.inbox.title}</h1>
        {rows.length > 0 && <p className="mt-2 text-muted">{t.inbox.text}</p>}
      </div>
      {rows.length === 0 ? (
        <EmptyState icon="mail" title={t.inbox.emptyTitle} description={t.inbox.emptyText} />
      ) : (
        <>
          <MessageList messages={rows.map((m) => ({ ...m, sentOn: formatDateTime(m.sentAt, locale) }))} t={t} />
          <Pagination path="/dashboard/messages" {...info} t={t} />
        </>
      )}
    </>
  );
}
