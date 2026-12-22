"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import type { Messages } from "@/i18n/types";
import { FormAlert } from "./form-alert";

export function ForgotPasswordForm({
  t,
  errors,
}: {
  t: Messages["auth"];
  errors: Messages["authErrors"];
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const { error } = await authClient.requestPasswordReset({
      email: String(form.get("email")).trim(),
      redirectTo: "/reset-password",
    });
    setPending(false);
    // The same message is shown whether or not the account exists.
    if (error && error.status === 429) {
      setError(authErrorMessage(error, errors));
      return;
    }
    if (error && error.code === "INVALID_EMAIL") {
      setError(errors.invalidEmail);
      return;
    }
    setSent(true);
  }

  if (sent) return <FormAlert tone="success">{t.forgotSent}</FormAlert>;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Input label={t.email} name="email" type="email" autoComplete="email" required />
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button type="submit" size="lg" loading={pending}>
        {t.forgotSubmit}
      </Button>
    </form>
  );
}
