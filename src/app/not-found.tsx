import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { getMessages } from "@/i18n/server";

export default async function NotFound() {
  const { t } = await getMessages();
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <Logo name={t.common.appName} />
      <h1 className="mt-8 text-2xl font-semibold tracking-tight">{t.common.notFoundTitle}</h1>
      <p className="mt-2 text-muted">{t.common.notFoundText}</p>
      <Link href="/" className={buttonClasses("secondary", "md") + " mt-6"}>
        {t.common.toHome}
      </Link>
    </main>
  );
}
