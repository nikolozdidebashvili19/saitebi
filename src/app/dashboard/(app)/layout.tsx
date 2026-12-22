import type { ReactNode } from "react";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { getMessages } from "@/i18n/server";
import { getSessionUser } from "@/server/session";

// Pages inside verify the session themselves (requireUserPage); this layout only draws the frame.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const [{ locale, t }, user] = await Promise.all([getMessages(), getSessionUser()]);
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <DashboardNav area="dashboard" isAdmin={user?.role === "admin"} locale={locale} t={t} />
      <main className="mx-auto flex w-full max-w-[1218px] min-w-0 flex-1 flex-col gap-7 px-4 py-7 sm:px-8 lg:px-14 lg:py-10">
        {children}
      </main>
    </div>
  );
}
