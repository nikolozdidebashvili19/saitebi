import type { ReactNode } from "react";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { getMessages } from "@/i18n/server";
import { connectDb } from "@/server/db";
import { getSessionUser } from "@/server/session";
import { countNewMessages } from "@/server/site-messages";

// Pages inside verify the session themselves (requireUserPage); this layout only draws the frame.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const [{ locale, t }, user] = await Promise.all([getMessages(), getSessionUser()]);
  if (user) await connectDb();
  const newMessages = user ? await countNewMessages(user.id) : 0;
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <DashboardNav area="dashboard" isAdmin={user?.role === "admin"} newMessages={newMessages} locale={locale} t={t} />
      <main className="mx-auto flex w-full max-w-[1218px] min-w-0 flex-1 flex-col gap-7 px-4 py-7 sm:px-8 lg:px-14 lg:py-10">
        {children}
      </main>
    </div>
  );
}
