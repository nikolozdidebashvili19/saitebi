"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Messages } from "@/i18n/types";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";
import { dayAndMonth } from "@/lib/booking";
import { cn } from "@/lib/cn";
import type { InboxMessage } from "@/server/site-messages";

const LINK = "break-all text-accent-hover underline underline-offset-3 hover:text-accent";

interface ListedMessage extends InboxMessage {
  /** When it was sent, written out by the server: not every browser knows the Georgian month names. */
  sentOn: string;
}

/** Customers' messages and requests, with a way to answer each and to tick it off. */
export function MessageList({ messages, t }: { messages: ListedMessage[]; t: Messages }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const form = t.site.form;

  async function setRead(message: InboxMessage, read: boolean) {
    setPending(message.id);
    setError(null);
    const result = await apiRequest(`/api/websites/${message.websiteId}/messages/${message.id}`, { method: "PATCH", body: JSON.stringify({ read }) });
    setPending(null);
    if (!result.ok) return setError({ id: message.id, text: apiErrorMessage(result.code, t.apiErrors) });
    router.refresh();
  }

  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
      {messages.map((m) => {
        const facts = [
          [form.service, m.service],
          [form.date, m.date && dayAndMonth(m.date, t)],
          [form.time, m.time],
          [form.guests, m.guests],
        ].filter(([, value]) => value);
        return (
          <li key={m.id} className="flex flex-col gap-3 p-4 sm:px-6 sm:py-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className={cn("min-w-0 break-words", m.read ? "font-medium" : "font-semibold")}>{m.name}</h2>
              {!m.read && <Badge tone="accent">{t.inbox.new}</Badge>}
              <p className="text-sm text-muted sm:ml-auto">
                <time dateTime={m.sentAt}>{m.sentOn}</time>
              </p>
            </div>
            <p className="text-sm break-words text-muted">
              {t.inbox.kinds[m.kind]} · {m.siteName}
            </p>
            {facts.length > 0 && (
              <dl className="flex flex-wrap gap-x-8 gap-y-2">
                {facts.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-medium break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {m.message && <p className="max-w-prose break-words whitespace-pre-line">{m.message}</p>}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {m.phone && (
                <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} className={LINK}>
                  {m.phone}
                </a>
              )}
              {m.email && (
                <a href={`mailto:${m.email}`} className={LINK}>
                  {m.email}
                </a>
              )}
              <Button variant="secondary" size="sm" loading={pending === m.id} onClick={() => setRead(m, !m.read)} className="sm:ml-auto">
                {m.read ? t.inbox.markNew : t.inbox.markRead}
              </Button>
            </div>
            {error?.id === m.id && <FormAlert tone="error">{error.text}</FormAlert>}
          </li>
        );
      })}
    </ul>
  );
}
