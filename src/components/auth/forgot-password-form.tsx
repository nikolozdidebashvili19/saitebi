"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { FormAlert } from "./form-alert";

export function ForgotPasswordForm({
  accountEmail,
  googleEnabled,
  t,
  errors,
}: {
  /** Filled in for owners who are already signed in. */
  accountEmail?: string;
  googleEnabled: boolean;
  t: Messages["auth"];
  errors: Messages["authErrors"];
}) {
  const [email, setEmail] = useState(accountEmail ?? "");
  const [step, setStep] = useState<"form" | "sent" | "resent">("form");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(nextStep: "sent" | "resent") {
    setPending(true);
    setError(null);
    // The server answers the same way whether or not the account exists.
    const { error } = await authClient.requestPasswordReset({
      email: email.trim(),
      redirectTo: "/reset-password",
    });
    setPending(false);
    if (error) {
      setError(authErrorMessage(error, errors));
      return;
    }
    setStep(nextStep);
  }

  if (step !== "form") {
    return (
      <div className="flex flex-col gap-6">
        <div role="status">
          <h2 className="text-lg font-semibold">{t.sentTitle}</h2>
          <p className="mt-1 text-muted wrap-anywhere">{format(t.sentText, { email: email.trim() })}</p>
        </div>
        <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-muted">
          {t.sentSteps.map((text) => (
            <li key={text} className="pl-1">
              {text}
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-2 border-t border-border pt-5 text-sm text-muted">
          <p>{t.sentHelp}</p>
          {googleEnabled && <p>{t.sentHelpGoogle}</p>}
        </div>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        {!error && step === "resent" && <FormAlert tone="success">{t.resentLink}</FormAlert>}
        <div className="flex flex-col gap-2">
          <Button variant="secondary" size="lg" loading={pending} onClick={() => send("resent")}>
            {t.resendLink}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            disabled={pending}
            onClick={() => {
              setError(null);
              setStep("form");
            }}
          >
            {t.otherEmail}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void send("sent");
      }}
      className="flex flex-col gap-4"
    >
      <Input
        label={t.email}
        name="email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button type="submit" size="lg" loading={pending}>
        {t.forgotSubmit}
      </Button>
    </form>
  );
}
