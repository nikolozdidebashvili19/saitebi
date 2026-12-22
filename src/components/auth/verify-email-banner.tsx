"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";

export function VerifyEmailBanner({
  email,
  t,
  errors,
}: {
  email: string;
  t: Messages["verify"];
  errors: Messages["authErrors"];
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function resend() {
    setState("sending");
    setError(null);
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/dashboard" });
    if (error) {
      setError(authErrorMessage(error, errors));
      setState("idle");
      return;
    }
    setState("sent");
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-warning/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">{t.bannerTitle}</p>
        <p className="mt-0.5 text-sm text-muted">{format(t.bannerText, { email })}</p>
        {error && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      {state === "sent" ? (
        <p role="status" className="shrink-0 text-sm font-medium text-success">
          {t.resent}
        </p>
      ) : (
        <Button
          variant="secondary"
          size="sm"
          className="shrink-0"
          loading={state === "sending"}
          onClick={resend}
        >
          {t.resend}
        </Button>
      )}
    </div>
  );
}
