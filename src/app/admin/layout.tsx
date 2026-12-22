import type { ReactNode } from "react";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { getMessages } from "@/i18n/server";

// Pages inside check the admin right themselves (requireAdminPage); this layout only draws the frame.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { locale, t } = await getMessages();
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <DashboardNav area="admin" locale={locale} t={t} />
      <main className="mx-auto flex w-full max-w-[1218px] min-w-0 flex-1 flex-col gap-7 px-4 py-7 sm:px-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
