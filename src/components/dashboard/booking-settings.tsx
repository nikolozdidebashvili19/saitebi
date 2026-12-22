"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { BookingStaff } from "./booking-staff";
import { FormAlert } from "@/components/auth/form-alert";
import { Button, IconButton } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";
import { dayAndMonth, dayName, DEFAULT_DURATION_MINUTES } from "@/lib/booking";
import { MAX_BOOKING_CAPACITY, type BookingSettings } from "@/lib/validation/booking";

/** Who does which service (or how many customers at once, when no team is listed), and days off. Each change is saved at once and applies right away. */
export function BookingSettingsForm({
  websiteId,
  settings,
  services,
  staff,
  today,
  t,
}: {
  websiteId: string;
  settings: BookingSettings;
  services: { id: string; name: string }[];
  staff: { id: string; name: string }[];
  today: string;
  t: Messages;
}) {
  const router = useRouter();
  const tb = t.bookings;
  const [saved, setSaved] = useState(settings);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const byName = staff.some((m) => saved.staff.find((s) => s.id === m.id)?.services.length !== 0);
  const closed = saved.closedDates.filter((date) => date >= today);

  async function save(change: Partial<BookingSettings>) {
    const next = { ...saved, closedDates: closed, ...change };
    setPending(true);
    setError(null);
    const result = await apiRequest(`/api/websites/${websiteId}`, { method: "PATCH", body: JSON.stringify({ booking: next }) });
    setPending(false);
    if (!result.ok) return setError(apiErrorMessage(result.code, t.apiErrors));
    setSaved(next);
    router.refresh();
  }

  function onAddClosed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = String(new FormData(event.currentTarget).get("date"));
    event.currentTarget.reset();
    void save({ closedDates: [...new Set([...closed, date])].sort() });
  }

  return (
    <div className="flex flex-col gap-6">
      {staff.length > 0 && <BookingStaff staff={staff} services={services} limits={saved.staff} disabled={pending} onChange={(limits) => save({ staff: limits })} t={t} />}
      {!byName && (
        <Select label={tb.capacity} hint={tb.capacityHint} value={saved.capacity} disabled={pending} onChange={(e) => save({ capacity: Number(e.target.value) })}>
          {Array.from({ length: MAX_BOOKING_CAPACITY }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </Select>
      )}
      <div>
        <h3 className="font-medium">{tb.closedTitle}</h3>
        <p className="mt-1 text-sm text-muted">{tb.closedHint}</p>
        {closed.length > 0 && (
          <ul className="mt-3 divide-y divide-border">
            {closed.map((date) => (
              <li key={date} className="flex items-center justify-between gap-3">
                <span>
                  {dayAndMonth(date, t)} <span className="text-muted">{dayName(date, t)}</span>
                </span>
                <IconButton
                  icon="close"
                  label={format(tb.closedRemove, { day: dayAndMonth(date, t) })}
                  disabled={pending}
                  onClick={() => save({ closedDates: closed.filter((d) => d !== date) })}
                />
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={onAddClosed} className="mt-3 flex flex-col gap-3">
          <Input label={tb.date} name="date" type="date" min={today} required />
          <Button type="submit" variant="secondary" disabled={pending} className="self-start">
            {tb.closedAdd}
          </Button>
        </form>
      </div>
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <p className="text-sm text-muted">{format(tb.durationNote, { n: String(DEFAULT_DURATION_MINUTES) })}</p>
    </div>
  );
}
