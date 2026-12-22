"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";
import { dayAndMonth, dayName, toMinutes, toTime } from "@/lib/booking";
import type { BookingItem } from "@/server/bookings";

/** Upcoming visits, day by day. */
export function BookingList({ websiteId, bookings, t }: { websiteId: string; bookings: BookingItem[]; t: Messages }) {
  const router = useRouter();
  const tb = t.bookings;
  const [selected, setSelected] = useState<BookingItem | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const days = [...new Set(bookings.map((b) => b.date))];

  async function cancel() {
    if (!selected) return;
    setPending(true);
    const result = await apiRequest(`/api/websites/${websiteId}/bookings/${selected.id}`, { method: "DELETE" });
    setPending(false);
    if (!result.ok) return setError(apiErrorMessage(result.code, t.apiErrors));
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-8">
      {days.map((date) => {
        const visits = bookings.filter((b) => b.date === date);
        return (
          <section key={date} aria-labelledby={`day-${date}`}>
            <div className="mb-3 flex items-baseline justify-between gap-4">
              <h2 id={`day-${date}`} className="text-lg font-semibold">
                {dayName(date, t)} <span className="font-normal text-muted">{dayAndMonth(date, t)}</span>
              </h2>
              <span className="text-sm text-muted">{format(tb.dayCount, { n: String(visits.length) })}</span>
            </div>
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
              {visits.map((b) => (
                <li key={b.id} className="flex items-start gap-4 p-4 sm:gap-6 sm:px-6">
                  <div className="w-14 shrink-0 tabular-nums">
                    <p className="text-lg leading-6 font-semibold">{b.time}</p>
                    <p className="text-sm text-muted">{toTime(toMinutes(b.time) + b.durationMinutes)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="leading-6 font-medium break-words">{b.name}</p>
                    {(b.service || b.staff) && <p className="text-sm break-words text-muted">{[b.service, b.staff].filter(Boolean).join(" · ")}</p>}
                    {b.message && <p className="mt-2 text-sm break-words">{b.message}</p>}
                    {b.phone && (
                      <a href={`tel:${b.phone.replace(/[^\d+]/g, "")}`} className="mt-2 inline-block text-accent-hover underline underline-offset-3 hover:text-accent">
                        {b.phone}
                      </a>
                    )}
                  </div>
                  <IconButton
                    icon="close"
                    label={`${tb.cancel}: ${b.name}, ${b.time}`}
                    onClick={() => {
                      setSelected(b);
                      setError(null);
                      setOpen(true);
                    }}
                  />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        id="cancel-booking"
        title={tb.cancelTitle}
        text={selected ? format(tb.cancelText, { name: selected.name, day: dayAndMonth(selected.date, t), time: selected.time }) : ""}
        error={error && <FormAlert tone="error">{error}</FormAlert>}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {tb.keep}
            </Button>
            <Button variant="danger" loading={pending} onClick={cancel}>
              {tb.cancel}
            </Button>
          </>
        }
      />
    </div>
  );
}
