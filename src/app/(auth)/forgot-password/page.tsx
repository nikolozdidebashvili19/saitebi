import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { SupportContact } from "@/components/auth/support-contact";
import { getMessages } from "@/i18n/server";
import { isGoogleEnabled } from "@/server/auth";
import { getSessionUser } from "@/server/session";

export default async function ForgotPasswordPage() {
  // Signed-in owners come here from their account page to change the password.
  const [{ locale, t }, user] = await Promise.all([getMessages(), getSessionUser()]);
  return (
    <AuthShell
      locale={locale}
      appName={t.common.appName}
      languageLabel={t.common.language}
      title={t.auth.forgotTitle}
      subtitle={t.auth.forgotSubtitle}
      footer={
        <>
          <Link href={user ? "/dashboard/account" : "/login"} className="font-medium text-foreground hover:underline">
            {user ? t.account.title : t.auth.toLogin}
          </Link>
          <SupportContact text={t.auth.supportText} />
        </>
      }
    >
      <ForgotPasswordForm
        accountEmail={user?.email}
        googleEnabled={isGoogleEnabled()}
        t={t.auth}
        errors={t.authErrors}
      />
    </AuthShell>
  );
}
