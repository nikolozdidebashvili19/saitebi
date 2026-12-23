import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ConfirmAccountDeletion, DeletionBlocked } from "@/components/auth/delete-account";
import { Card } from "@/components/ui/card";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { deletionBlocker } from "@/server/account-deletion";
import { requireUserPage } from "@/server/session";
import { listWebsites } from "@/server/websites";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.account.deleteTitle} – ${t.common.appName}`, referrer: "no-referrer" };
}

/** The emailed link leads here. Opening it deletes nothing; the owner still has to press the button. */
export default async function DeleteAccountPage({ searchParams }: PageProps<"/dashboard/account/delete">) {
  const { token } = await searchParams;
  if (typeof token !== "string" || !token) redirect("/dashboard/account");
  const user = await requireUserPage(`/dashboard/account/delete?token=${encodeURIComponent(token)}`);
  const [{ t }, blocker, sites] = await Promise.all([getMessages(), deletionBlocker(user.id), listWebsites(user.id)]);
  const ta = t.account;

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{ta.deleteTitle}</h1>
      <Card className="flex flex-col gap-6 p-6 md:p-8">
        <p className="wrap-anywhere">{format(ta.deleteWarning, { email: user.email })}</p>
        {sites.length > 0 && (
          <div>
            <h2 className="font-semibold">{ta.deleteSites}</h2>
            <ul className="mt-2 list-disc pl-5 marker:text-muted">
              {sites.map((s) => (
                <li key={String(s._id)} className="break-words">
                  {s.businessName}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-sm text-muted">{ta.deleteKept}</p>
        {blocker ? <DeletionBlocked blocker={blocker} t={t} /> : <ConfirmAccountDeletion token={token} t={t} />}
      </Card>
    </div>
  );
}
