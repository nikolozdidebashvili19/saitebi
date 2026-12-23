import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { OrDivider } from "@/components/auth/divider";
import { FormAlert } from "@/components/auth/form-alert";
import { GoogleButton } from "@/components/auth/google-button";
import { LoginForm } from "@/components/auth/login-form";
import { SupportContact } from "@/components/auth/support-contact";
import { getMessages } from "@/i18n/server";
import { safeNextPath } from "@/lib/redirect";
import { isGoogleEnabled } from "@/server/auth";
import { getSessionUser } from "@/server/session";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next: rawNext, deleted } = await searchParams;
  const next = safeNextPath(typeof rawNext === "string" ? rawNext : null);
  const user = await getSessionUser();
  if (user?.status === "active") redirect(next);

  const { locale, t } = await getMessages();
  return (
    <AuthShell
      locale={locale}
      appName={t.common.appName}
      languageLabel={t.common.language}
      title={t.auth.loginTitle}
      subtitle={t.auth.loginSubtitle}
      footer={
        <>
          {t.auth.noAccount}{" "}
          <Link href="/register" className="font-medium text-foreground hover:underline">
            {t.auth.toRegister}
          </Link>
          <SupportContact text={t.auth.supportText} />
        </>
      }
    >
      {deleted && (
        <div className="mb-6">
          <FormAlert tone="success">{t.account.deleted}</FormAlert>
        </div>
      )}
      {isGoogleEnabled() && (
        <>
          <GoogleButton label={t.auth.continueWithGoogle} callbackURL={next} errors={t.authErrors} />
          <OrDivider label={t.common.or} />
        </>
      )}
      <LoginForm next={next} t={t.auth} errors={t.authErrors} />
    </AuthShell>
  );
}
