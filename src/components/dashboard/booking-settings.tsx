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
import { addDays, dateRanges, datesBetween, dayAndMonth, dayName, DEFAULT_DURATION_MINUTES } from "@/lib/booking";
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
  const [from, setFrom] = useState("");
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
    const to = String(new FormData(event.currentTarget).get("to")) || from;
    event.currentTarget.reset();
    setFrom("");
    void save({ closedDates: [...new Set([...closed, ...datesBetween(from, to)])].sort() });
  }

  const rangeName = ({ from, to }: { from: string; to: string }) => (from === to ? dayAndMonth(from, t) : `${dayAndMonth(from, t)} – ${dayAndMonth(to, t)}`);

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
            {dateRanges(closed).map((range) => (
              <li key={range.from} className="flex items-center justify-between gap-3">
                {range.from === range.to ? (
                  <span>
                    {dayAndMonth(range.from, t)} <span className="text-muted">{dayName(range.from, t)}</span>
                  </span>
                ) : (
                  <span>{rangeName(range)}</span>
                )}
                <IconButton
                  icon="close"
                  label={format(tb.closedRemove, { day: rangeName(range) })}
                  disabled={pending}
                  onClick={() => save({ closedDates: closed.filter((d) => d < range.from || d > range.to) })}
                />
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={onAddClosed} className="mt-3 flex flex-col gap-3">
          <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <Input label={tb.closedFrom} type="date" min={today} value={from} onChange={(e) => setFrom(e.target.value)} required />
            <Input label={tb.closedTo} name="to" type="date" min={from || today} max={from && addDays(from, 60)} />
          </div>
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
