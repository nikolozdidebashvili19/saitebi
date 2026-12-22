import { Checkbox } from "@/components/ui/input";
import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import type { BookingSettings } from "@/lib/validation/booking";

type StaffLimits = BookingSettings["staff"];
type Choice = { id: string; name: string };

/** Who can be booked, and for which services. People who do everything have no entry in the settings. */
export function BookingStaff({
  staff,
  services,
  limits,
  disabled,
  onChange,
  t,
}: {
  staff: Choice[];
  services: Choice[];
  limits: StaffLimits;
  disabled: boolean;
  onChange: (limits: StaffLimits) => void;
  t: Messages;
}) {
  const tb = t.bookings;
  const all = services.map((s) => s.id);
  /** The services a person does; null means all of them, [] that nobody can book them. */
  const doneBy = (id: string) => limits.find((l) => l.id === id)?.services.filter((s) => all.includes(s)) ?? null;
  const bookable = staff.filter((m) => limits.find((l) => l.id === m.id)?.services.length !== 0);
  const uncovered = bookable.length > 0 ? services.filter((s) => bookable.every((m) => doneBy(m.id)?.includes(s.id) === false)) : [];

  function set(id: string, done: string[] | null) {
    const others = limits.filter((l) => l.id !== id && staff.some((m) => m.id === l.id));
    onChange(done === null || (done.length > 0 && done.length === all.length) ? others : [...others, { id, services: done }]);
  }

  return (
    <div>
      <h3 className="font-medium">{tb.staffTitle}</h3>
      <p className="mt-1 text-sm text-muted">{tb.staffHint}</p>
      <ul className="mt-3 divide-y divide-border">
        {staff.map((m) => {
          const done = doneBy(m.id);
          const on = bookable.includes(m);
          return (
            <li key={m.id}>
              <details className="group py-3">
                <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium break-words">{m.name}</span>
                    <span className="block text-sm text-muted">
                      {!on ? tb.staffOff : done === null ? tb.staffAll : format(tb.staffSome, { n: String(done.length), total: String(all.length) })}
                    </span>
                  </span>
                  <Icon name="chevron-right" className="size-4 shrink-0 text-muted transition-transform group-open:rotate-90" />
                </summary>
                <div className="mt-3 flex flex-col gap-2.5">
                  <Checkbox label={tb.staffBookable} checked={on} disabled={disabled} onChange={(e) => set(m.id, e.target.checked ? null : [])} />
                  {on && services.length > 1 && (
                    <fieldset className="flex flex-col gap-2.5 border-l border-border pl-4">
                      <legend className="sr-only">{format(tb.staffServices, { name: m.name })}</legend>
                      {services.map((s) => (
                        <Checkbox
                          key={s.id}
                          label={s.name}
                          checked={done?.includes(s.id) ?? true}
                          disabled={disabled}
                          onChange={(e) => set(m.id, e.target.checked ? [...(done ?? []), s.id] : (done ?? all).filter((x) => x !== s.id))}
                        />
                      ))}
                    </fieldset>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      {uncovered.length > 0 && (
        <p role="status" className="mt-2 text-sm text-danger">
          {format(tb.staffUncovered, { services: uncovered.map((s) => s.name).join(", ") })}
        </p>
      )}
    </div>
  );
}
