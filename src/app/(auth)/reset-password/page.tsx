import Link from "next/link";
import { AuthShell } from "@/components/auth/auth-shell";
import { FormAlert } from "@/components/auth/form-alert";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { buttonClasses } from "@/components/ui/button";
import { getMessages } from "@/i18n/server";
import { PASSWORD_MIN_LENGTH } from "@/server/auth";

export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token, error } = await searchParams;
  const { locale, t } = await getMessages();
  const validToken = typeof token === "string" && token.length > 0 && !error;

  return (
    <AuthShell
      locale={locale}
      appName={t.common.appName}
      languageLabel={t.common.language}
      title={t.auth.resetTitle}
    >
      {validToken ? (
        <ResetPasswordForm
          token={token}
          minPasswordLength={PASSWORD_MIN_LENGTH}
          t={t.auth}
          errors={t.authErrors}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <FormAlert tone="error">{t.auth.resetInvalid}</FormAlert>
          <Link href="/forgot-password" className={buttonClasses("secondary", "lg")}>
            {t.auth.forgotSubmit}
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
