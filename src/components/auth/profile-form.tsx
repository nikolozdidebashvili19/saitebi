"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Messages } from "@/i18n/types";
import { authClient, authErrorMessage } from "@/lib/auth-client";
import { FormAlert } from "./form-alert";

export function ProfileForm({ name, t }: { name: string; t: Messages }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = String(new FormData(event.currentTarget).get("name")).trim();
    if (!next) return;
    setPending(true);
    setMessage(null);
    const { error } = await authClient.updateUser({ name: next });
    setPending(false);
    setMessage(error ? { tone: "error", text: authErrorMessage(error, t.authErrors) } : { tone: "success", text: t.account.saved });
    if (!error) router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Input label={t.auth.name} name="name" defaultValue={name} required maxLength={100} autoComplete="name" />
      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
      <Button type="submit" variant="secondary" loading={pending} className="self-start">
        {t.common.save}
      </Button>
    </form>
  );
}
