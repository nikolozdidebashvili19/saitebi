"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import type { Messages } from "@/i18n/types";
import { FormAlert } from "./form-alert";

export function ResetPasswordForm({
  token,
  minPasswordLength,
  t,
  errors,
}: {
  token: string;
  minPasswordLength: number;
  t: Messages["auth"];
  errors: Messages["authErrors"];
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const { error } = await authClient.resetPassword({
      newPassword: String(form.get("password")),
      token,
    });
    setPending(false);
    if (error) {
      setError(error.code === "INVALID_TOKEN" ? t.resetInvalid : authErrorMessage(error, errors));
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <FormAlert tone="success">{t.resetDone}</FormAlert>
        <Link href="/login" className={buttonClasses("primary", "lg")}>
          {t.toLogin}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Input
        label={t.newPassword}
        name="password"
        type="password"
        autoComplete="new-password"
        hint={t.passwordHint}
        required
        minLength={minPasswordLength}
      />
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button type="submit" size="lg" loading={pending}>
        {t.resetSubmit}
      </Button>
    </form>
  );
}
