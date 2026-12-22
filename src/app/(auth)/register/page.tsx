import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { OrDivider } from "@/components/auth/divider";
import { GoogleButton } from "@/components/auth/google-button";
import { RegisterForm } from "@/components/auth/register-form";
import { getMessages } from "@/i18n/server";
import { PASSWORD_MIN_LENGTH, isGoogleEnabled } from "@/server/auth";
import { getSessionUser } from "@/server/session";

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user?.status === "active") redirect("/dashboard");

  const { locale, t } = await getMessages();
  return (
    <AuthShell
      locale={locale}
      appName={t.common.appName}
      languageLabel={t.common.language}
      title={t.auth.registerTitle}
      subtitle={t.auth.registerSubtitle}
      footer={
        <>
          {t.auth.haveAccount}{" "}
          <Link href="/login" className="font-medium text-foreground hover:underline">
            {t.auth.toLogin}
          </Link>
        </>
      }
    >
      {isGoogleEnabled() && (
        <>
          <GoogleButton label={t.auth.continueWithGoogle} callbackURL="/dashboard" errors={t.authErrors} />
          <OrDivider label={t.common.or} />
        </>
      )}
      <RegisterForm
        locale={locale}
        minPasswordLength={PASSWORD_MIN_LENGTH}
        t={t.auth}
        errors={t.authErrors}
      />
    </AuthShell>
  );
}
