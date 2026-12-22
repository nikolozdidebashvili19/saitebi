"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import type { Messages } from "@/i18n/types";
import { FormAlert } from "./form-alert";

export function LoginForm({
  next,
  t,
  errors,
}: {
  next: string;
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

    const { error } = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (error) {
      setError(authErrorMessage(error, errors));
      setPending(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Input label={t.email} name="email" type="email" autoComplete="email" required />
      <div className="flex flex-col gap-1.5">
        <Input
          label={t.password}
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <Link href="/forgot-password" className="self-end text-sm text-muted hover:text-foreground">
          {t.forgotLink}
        </Link>
      </div>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <Button type="submit" size="lg" loading={pending}>
        {t.loginSubmit}
      </Button>
    </form>
  );
}
