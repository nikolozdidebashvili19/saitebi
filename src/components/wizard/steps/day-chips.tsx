import type { Messages } from "@/i18n/types";

/** Days of the week to tick, Monday first. With a `name` they are part of the form and at least one is needed. */
export function DayChips({
  label,
  value,
  onChange,
  name,
  t,
}: {
  label: string;
  value: readonly number[];
  onChange: (days: number[]) => void;
  name?: string;
  t: Messages;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-7 gap-1.5">
      {t.calendar.weekdays.map((weekday, day) => (
        <label
          key={weekday}
          title={weekday}
          className="relative flex h-11 cursor-pointer items-center justify-center rounded-lg border border-border-strong bg-surface text-sm font-medium transition-colors duration-150 select-none hover:bg-subtle has-checked:border-accent has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
        >
          <input
            type="checkbox"
            name={name}
            value={day}
            checked={value.includes(day)}
            required={Boolean(name) && value.length === 0}
            onChange={(e) => onChange(e.target.checked ? [...value, day].sort() : value.filter((d) => d !== day))}
            aria-label={weekday}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
          <span aria-hidden>{weekday.slice(0, 3)}</span>
        </label>
      ))}
    </div>
  );
}
