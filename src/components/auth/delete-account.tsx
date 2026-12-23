"use client";

import Link from "next/link";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import type { DeletionBlocker } from "@/server/account-deletion";
import { FormAlert } from "./form-alert";

/** Why the account cannot be deleted yet, and where to change that. */
export function DeletionBlocked({ blocker, t }: { blocker: DeletionBlocker; t: Messages }) {
  if (blocker === "ACCOUNT_SUSPENDED") return <p>{t.authErrors.suspended}</p>;
  if (blocker === "ACCOUNT_IS_ADMIN") return <p>{t.account.deleteAdmin}</p>;
  return (
    <div className="flex flex-col items-start gap-4">
      <p>{t.account.deleteSubscribed}</p>
      <Link href="/dashboard/subscriptions" className={buttonClasses("secondary", "md")}>
        {t.account.deleteToSubscriptions}
      </Link>
    </div>
  );
}

/** First step: a link to the owner's mailbox, so an unlocked computer is not enough to delete an account. */
export function RequestAccountDeletion({ email, t }: { email: string; t: Messages }) {
  const [step, setStep] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setStep("sending");
    setError(null);
    const { error } = await authClient.deleteUser();
    if (error) setError(authErrorMessage(error, t.authErrors));
    setStep(error ? "idle" : "sent");
  }

  if (step === "sent") return <FormAlert tone="success">{format(t.account.deleteSent, { email })}</FormAlert>;
  return (
    <div className="flex flex-col items-start gap-4">
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button variant="secondary" className="text-danger" loading={step === "sending"} onClick={send}>
        {t.account.deleteRequest}
      </Button>
    </div>
  );
}

/** Second step, on the page the email links to. */
export function ConfirmAccountDeletion({ token, t }: { token: string; t: Messages }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setError(null);
    const { error } = await authClient.deleteUser({ token });
    if (!error) {
      // A full page load, so nothing of the account stays in the browser's memory.
      window.location.replace("/login?deleted=1");
      return;
    }
    setPending(false);
    setError(
      error.code === "INVALID_TOKEN"
        ? t.account.deleteLinkInvalid
        : error.code === "SUBSCRIPTION_ACTIVE"
          ? t.account.deleteSubscribed
          : authErrorMessage(error, t.authErrors),
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <div className="flex flex-wrap gap-3">
        <Button variant="danger" loading={pending} onClick={confirm}>
          {t.account.deleteConfirm}
        </Button>
        <Link href="/dashboard/account" className={buttonClasses("secondary", "md")}>
          {t.account.deleteKeep}
        </Link>
      </div>
    </div>
  );
}
