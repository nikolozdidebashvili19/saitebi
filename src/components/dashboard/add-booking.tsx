"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { Input, Select } from "@/components/ui/input";
import type { Messages } from "@/i18n/types";
import { apiErrorMessage, apiRequest } from "@/lib/api-client";
import { dayAndMonth, dayName } from "@/lib/booking";
import { useOpenDays } from "@/lib/use-open-days";

type Choice = { id: string; name: string };
interface Props {
  websiteId: string;
  services: Choice[];
  staff: Choice[];
  t: Messages;
}

/** Lets the owner write in a visit agreed by phone. */
export function AddBooking(props: Props) {
  const { t } = props;
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icon name="plus" />
        {t.bookings.add}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} labelledBy="add-booking">
        <div className="p-6">
          <h2 id="add-booking" className="text-lg font-semibold">
            {t.bookings.addTitle}
          </h2>
          <p className="mt-1 mb-5 text-sm text-muted">{t.bookings.addText}</p>
          {open && <AddBookingForm {...props} onClose={() => setOpen(false)} />}
        </div>
      </Dialog>
    </>
  );
}

function AddBookingForm({ websiteId, services, staff, t, onClose }: Props & { onClose: () => void }) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [staffId, setStaffId] = useState("");
  const [date, setDate] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endpoint = `/api/websites/${websiteId}/bookings`;
  const { times, loading, failed, reload } = useOpenDays(`${endpoint}?service=${encodeURIComponent(serviceId)}`);
  const offered = staff.filter((s) => times?.staff.some((x) => x.id === s.id));
  const days = times?.staff.find((s) => s.id === staffId)?.days ?? times?.days;
  const day = days?.find((d) => d.date === date) ?? days?.[0];

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!day) return;
    const { time, name, phone, message } = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setError(null);
    const result = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify({ service: serviceId, staff: staffId, date: day.date, time, name, phone, message }),
    });
    setPending(false);
    if (result.ok) {
      onClose();
      router.refresh();
    } else if (result.code === "conflict") {
      setError(t.bookings.timeTaken);
      reload();
    } else {
      setError(apiErrorMessage(result.code, t.apiErrors));
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {services.length > 0 && (
        <Select label={t.site.form.service} value={serviceId} onChange={(e) => {
            setServiceId(e.target.value);
            setStaffId("");
          }}
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      )}
      {offered.length > 0 && (
        <Select label={t.site.booking.specialist} value={staffId} onChange={(e) => setStaffId(e.target.value)}>
          {offered.length > 1 && <option value="">{t.site.booking.anyone}</option>}
          {offered.map((s) => (
            <option key={s.id} value={offered.length > 1 ? s.id : ""}>
              {s.name}
            </option>
          ))}
        </Select>
      )}
      <div className="grid grid-cols-[2fr_1fr] gap-3">
        <Select label={t.bookings.date} value={day?.date ?? ""} disabled={!day} onChange={(e) => setDate(e.target.value)}>
          {days?.map((d) => (
            <option key={d.date} value={d.date}>
              {dayAndMonth(d.date, t)}, {dayName(d.date, t)}
            </option>
          ))}
        </Select>
        <Select label={t.bookings.time} name="time" disabled={!day} key={`${staffId} ${day?.date}`}>
          {day?.times.map((time) => (
            <option key={time}>{time}</option>
          ))}
        </Select>
      </div>
      {loading && <p className="text-sm text-muted">{t.site.booking.loading}</p>}
      {(failed || days?.length === 0) && <FormAlert tone="error">{failed ? t.site.booking.loadError : t.bookings.noFreeTimes}</FormAlert>}
      <Input label={t.emails.customerName} name="name" required maxLength={100} autoComplete="off" />
      <Input label={t.bookings.phoneOptional} name="phone" type="tel" pattern="\+?[\d\s\(\)\-]{6,20}" autoComplete="off" />
      <Input label={t.bookings.note} name="message" maxLength={1000} />
      {error && <FormAlert tone="error">{error}</FormAlert>}
      <div className="mt-2 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          {t.common.cancel}
        </Button>
        <Button type="submit" loading={pending} disabled={!day}>
          {t.bookings.save}
        </Button>
      </div>
    </form>
  );
}
