import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DeletionBlocked, RequestAccountDeletion } from "@/components/auth/delete-account";
import { ProfileForm } from "@/components/auth/profile-form";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getMessages } from "@/i18n/server";
import { deletionBlocker } from "@/server/account-deletion";
import { requireUserPage } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: `${t.account.title} – ${t.common.appName}` };
}

export default async function AccountPage() {
  const user = await requireUserPage("/dashboard/account");
  const [{ t }, blocker] = await Promise.all([getMessages(), deletionBlocker(user.id)]);
  const ta = t.account;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{ta.title}</h1>
        <SignOutButton label={t.auth.logout} />
      </div>
      {!user.emailVerified && <VerifyEmailBanner email={user.email} t={t.verify} errors={t.authErrors} />}

      <Card className="divide-y divide-border">
        <Row title={ta.profileTitle} text={ta.profileText}>
          <ProfileForm name={user.name} t={t} />
        </Row>
        <Row title={t.auth.email} text={ta.emailText}>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="break-all">{user.email}</span>
            <Badge tone={user.emailVerified ? "success" : "warning"}>{user.emailVerified ? ta.emailConfirmed : ta.emailNotConfirmed}</Badge>
          </p>
        </Row>
        <Row title={ta.passwordTitle} text={ta.passwordText}>
          <Link href="/forgot-password" className={buttonClasses("secondary", "md")}>
            {t.auth.forgotSubmit}
          </Link>
        </Row>
        <Row title={ta.deleteTitle} text={ta.deleteText}>
          {blocker ? <DeletionBlocked blocker={blocker} t={t} /> : <RequestAccountDeletion email={user.email} t={t} />}
        </Row>
      </Card>
    </div>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-5 p-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:p-8">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-muted">{text}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
