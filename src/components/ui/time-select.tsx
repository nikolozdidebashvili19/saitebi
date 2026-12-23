import { toMinutes, toTime } from "@/lib/booking";
import { cn } from "@/lib/cn";
import { FIELD } from "./input";

const EVERY_MINUTES = 15;
const DAY_MINUTES = 24 * 60;

/** A time of day picked from a list, which is quicker than typing hours and minutes. */
export function TimeSelect({
  label,
  value,
  onChange,
  after,
  name,
  invalid,
}: {
  /** Read out by screen readers; the visible label sits outside. */
  label: string;
  value: string;
  onChange: (time: string) => void;
  /** Offer only later times than this. */
  after?: string;
  name?: string;
  invalid?: boolean;
}) {
  const quarters = Array.from({ length: DAY_MINUTES / EVERY_MINUTES }, (_, i) => toTime(i * EVERY_MINUTES));
  // Times saved earlier may fall between the quarters.
  const times = [...new Set([...quarters, value])].sort().filter((time) => !after || toMinutes(time) > toMinutes(after));
  return (
    <select
      name={name}
      aria-label={label}
      aria-invalid={invalid || undefined}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(FIELD, "h-11 min-w-0 cursor-pointer tabular-nums")}
    >
      {times.map((time) => (
        <option key={time} value={time}>
          {time}
        </option>
      ))}
    </select>
  );
}
