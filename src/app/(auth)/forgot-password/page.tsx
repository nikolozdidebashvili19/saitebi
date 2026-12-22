import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { getMessages } from "@/i18n/server";

export default async function ForgotPasswordPage() {
  const { locale, t } = await getMessages();
  return (
    <AuthShell
      locale={locale}
      appName={t.common.appName}
      languageLabel={t.common.language}
      title={t.auth.forgotTitle}
      subtitle={t.auth.forgotSubtitle}
      footer={
        <Link href="/login" className="font-medium text-foreground hover:underline">
          {t.auth.toLogin}
        </Link>
      }
    >
      <ForgotPasswordForm t={t.auth} errors={t.authErrors} />
    </AuthShell>
  );
}
