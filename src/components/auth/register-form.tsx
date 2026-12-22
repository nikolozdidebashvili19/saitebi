"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import type { Locale, Messages } from "@/i18n/types";
import { FormAlert } from "./form-alert";

export function RegisterForm({
  locale,
  minPasswordLength,
  t,
  errors,
}: {
  locale: Locale;
  minPasswordLength: number;
  t: Messages["auth"];
  errors: Messages["authErrors"];
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    const { error } = await authClient.signUp.email({
      name: String(form.get("name")).trim(),
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
      locale,
      // Where the email confirmation link lands.
      callbackURL: "/dashboard",
    });
    if (error) {
      setError(authErrorMessage(error, errors));
      setPending(false);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Input label={t.name} name="name" autoComplete="name" required maxLength={120} />
      <Input label={t.email} name="email" type="email" autoComplete="email" required />
      <Input
        label={t.password}
        name="password"
        type="password"
        autoComplete="new-password"
        hint={t.passwordHint}
        required
        minLength={minPasswordLength}
      />
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button type="submit" size="lg" loading={pending}>
        {t.registerSubmit}
      </Button>
    </form>
  );
}
