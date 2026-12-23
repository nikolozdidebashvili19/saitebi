"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Checkbox, Input } from "@/components/ui/input";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import type { Messages } from "@/i18n/types";
import { FormAlert } from "./form-alert";

/** A used or expired link, with the way to a new one. */
export function ExpiredLink({ t }: { t: Messages["auth"] }) {
  return (
    <div className="flex flex-col gap-4">
      <FormAlert tone="error">{t.resetInvalid}</FormAlert>
      <Link href="/forgot-password" className={buttonClasses("primary", "lg")}>
        {t.requestNewLink}
      </Link>
    </div>
  );
}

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
  const [expired, setExpired] = useState(false);
  const [visible, setVisible] = useState(false);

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
    if (error?.code === "INVALID_TOKEN") {
      setExpired(true);
      return;
    }
    if (error) {
      setError(authErrorMessage(error, errors));
      return;
    }
    setDone(true);
  }

  if (expired) return <ExpiredLink t={t} />;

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
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        hint={t.passwordHint}
        required
        minLength={minPasswordLength}
      />
      <Checkbox label={t.showPassword} checked={visible} onChange={(e) => setVisible(e.target.checked)} />
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button type="submit" size="lg" loading={pending}>
        {t.resetSubmit}
      </Button>
    </form>
  );
}
