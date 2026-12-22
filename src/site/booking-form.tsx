"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { apiRequest } from "@/lib/api-client";
import { dayAndMonth, dayName } from "@/lib/booking";
import { cn } from "@/lib/cn";
import { useOpenDays } from "@/lib/use-open-days";
import type { BusinessInfoInput } from "@/lib/validation/website";

const OPTION =
  "s-input relative flex cursor-pointer leading-tight " +
  "has-checked:border-[var(--site-primary)] has-checked:bg-[var(--site-primary)] has-checked:text-[var(--site-primary-text)] " +
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--site-primary)]";
const CHOICE = `${OPTION} flex-col items-center justify-center text-center`;
const FIELD = "flex min-w-0 flex-col gap-1.5 text-sm font-medium";

export interface Specialist {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo?: ReactNode;
}

/**
 * Books a visit on a generated site: service, specialist, day, free time, then
 * name and phone. Previews show times from the opening hours and cannot be sent.
 */
export function BookingForm({
  websiteId,
  disabled,
  services,
  staff,
  hours,
  phone,
  t,
}: {
  websiteId: string;
  disabled: boolean;
  services: { id: string; name: string; durationMinutes?: number }[];
  /** The team; the server says who does the chosen service. */
  staff: Specialist[];
  hours: BusinessInfoInput["workingHours"];
  /** Link to call the business, shown where booking online does not work out. */
  phone?: ReactNode;
  /** Only the texts used here, as they are sent to every visitor. */
  t: Pick<Messages, "calendar"> & Pick<Messages["site"], "booking" | "form">;
}) {
  const tb = t.booking;
  const tf = t.form;
  const [serviceId, setServiceId] = useState(services.length === 1 ? services[0].id : "");
  const [staffId, setStaffId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "taken" | "error" | "rate_limited">("idle");
  // Bots tend to submit instantly; the server rejects implausibly fast submissions.
  const [startedAt] = useState(() => Date.now());

  const endpoint = `/api/sites/${websiteId}/bookings`;
  const service = services.find((s) => s.id === serviceId);
  const ready = services.length === 0 || service !== undefined;
  const { times, loading, failed, reload } = useOpenDays(
    ready ? `${endpoint}${service ? `?service=${encodeURIComponent(service.id)}` : ""}` : null,
    service?.durationMinutes,
    disabled ? hours : undefined,
  );
  const offered = !times ? [] : disabled ? staff : staff.filter((s) => times.staff.some((x) => x.id === s.id));
  const specialist = offered.length === 1 ? offered[0] : offered.find((s) => s.id === staffId);
  const days = times?.staff.find((s) => s.id === specialist?.id)?.days ?? times?.days;
  const day = days?.find((d) => d.date === date) ?? days?.[0];

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || !day || !time) return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    setState("sending");
    const result = await apiRequest<{ staffId: string | null }>(endpoint, {
      method: "POST",
      body: JSON.stringify({
        service: service?.id,
        staff: specialist?.id,
        date: day.date,
        time,
        name: value("name"),
        phone: value("phone"),
        message: value("message"),
        company: value("company"),
        elapsedMs: Date.now() - startedAt,
      }),
    });
    if (result.ok) {
      setDate(day.date);
      // Whoever was free, when the customer had no preference.
      setStaffId(result.data.staffId ?? "");
      setState("done");
    } else if (result.code === "conflict") {
      setTime("");
      setState("taken");
      reload();
    } else {
      setState(result.code === "rate_limited" ? "rate_limited" : "error");
    }
  }

  if (state === "done") {
    const booked = staff.find((s) => s.id === staffId);
    return (
      <div role="status" className="s-surface s-radius p-6">
        <p className="s-heading text-2xl">{tb.doneTitle}</p>
        <p className="mt-3 text-lg font-medium">{format(tb.doneText, { day: dayAndMonth(date, t), time })}</p>
        {service && <p>{service.name}</p>}
        {booked && (
          <p>
            {tb.specialist}: {booked.name}
          </p>
        )}
        <p className="s-muted mt-4 text-sm">
          {tb.doneHint} {phone}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      {services.length > 1 && (
        <label className={FIELD}>
          {tf.service}
          <select
            value={serviceId}
            required
            onChange={(e) => {
              setServiceId(e.target.value);
              setStaffId("");
              setTime("");
            }}
            className="s-input font-normal"
          >
            <option value="">{tb.service}</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {loading && <p className="s-muted text-sm">{tb.loading}</p>}
      {failed && (
        <p role="alert" className="text-sm">
          {tb.loadError}{" "}
          <button type="button" onClick={reload} className="s-underline cursor-pointer font-medium">
            {tb.retry}
          </button>
        </p>
      )}
      {offered.length > 0 && (
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm font-medium">{offered.length === 1 ? tb.specialist : tb.chooseSpecialist}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(offered.length === 1 ? offered : [{ id: "", name: tb.anyone, role: "", bio: tb.anyoneHint }, ...offered]).map((s: Specialist) => (
              <label key={s.id} className={cn(OPTION, "items-start gap-3 text-left")}>
                <input
                  type="radio"
                  name="staff"
                  checked={s.id === (specialist?.id ?? "")}
                  onChange={() => {
                    setStaffId(s.id);
                    setTime("");
                  }}
                  className="sr-only"
                />
                {s.photo}
                <span className="min-w-0 flex-1 text-sm break-words">
                  <span className="block text-base font-semibold">{s.name}</span>
                  {s.role && <span className="mt-1 block">{s.role}</span>}
                  {s.bio && <span className="mt-1 line-clamp-3 leading-snug opacity-80">{s.bio}</span>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {days?.length === 0 && (
        <p>
          {specialist && offered.length > 1 ? tb.noTimesWith : tb.noTimes} {phone}
        </p>
      )}

      {day && days && (
        <>
          <fieldset className="min-w-0">
            <legend className="mb-1.5 text-sm font-medium">{tb.day}</legend>
            <div className="-m-1 flex snap-x scroll-px-1 gap-2 overflow-x-auto p-1 pb-3 [scrollbar-width:thin]">
              {days.map((d) => (
                <label key={d.date} className={cn(CHOICE, "w-auto! shrink-0 snap-start")}>
                  <input
                    type="radio"
                    name="day"
                    checked={d.date === day.date}
                    onChange={() => {
                      setDate(d.date);
                      setTime("");
                    }}
                    className="sr-only"
                  />
                  <span className="text-xs">{dayName(d.date, t)}</span>
                  <span className="mt-1 font-semibold">{dayAndMonth(d.date, t)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="min-w-0">
            <legend className="mb-1.5 text-sm font-medium">{tb.time}</legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-2">
              {day.times.map((slot) => (
                <label key={slot} className={CHOICE}>
                  <input type="radio" name="time" required checked={slot === time} onChange={() => setTime(slot)} className="sr-only" />
                  {slot}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={FIELD}>
              {tf.name}
              <input name="name" required maxLength={100} autoComplete="name" className="s-input font-normal" />
            </label>
            <label className={FIELD}>
              {tf.phone}
              <input name="phone" type="tel" required pattern="\+?[\d\s\(\)\-]{6,20}" autoComplete="tel" className="s-input font-normal" />
            </label>
            <label className={cn(FIELD, "sm:col-span-2")}>
              {tb.note}
              <input name="message" maxLength={1000} className="s-input font-normal" />
            </label>
            {/* Honeypot: hidden from people, filled in by bots. */}
            <label aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              Company
              <input name="company" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
        </>
      )}

      {disabled && <p className="s-muted text-sm">{tf.previewDisabled}</p>}
      {(state === "taken" || state === "error" || state === "rate_limited") && (
        <p role="alert" className="text-sm font-medium">
          {{ taken: tb.timeTaken, error: tb.error, rate_limited: tb.rateLimited }[state]}
        </p>
      )}
      {day && (
        <button type="submit" disabled={disabled || state === "sending"} className="s-btn s-btn-primary self-start disabled:opacity-60">
          {tb.submit}
        </button>
      )}
    </form>
  );
}
