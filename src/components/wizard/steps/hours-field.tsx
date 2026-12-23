import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/input";
import { TimeSelect } from "@/components/ui/time-select";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { closesNextDay, isAllDay, usualHours, withDays, withTimes, withVaried, type DayHours, type WeekHours } from "@/lib/working-hours";
import { DayChips } from "./day-chips";

const PRESETS = { everyDay: [0, 1, 2, 3, 4, 5, 6], weekdays: [0, 1, 2, 3, 4], withSaturday: [0, 1, 2, 3, 4, 5] } as const;
const ALL_DAY = { open: "00:00", close: "00:00" };
const DAYTIME = { open: "10:00", close: "19:00" };

/** Opening hours: tick the days, set the time once. Single days can differ. */
export function HoursField({
  week,
  onChange,
  errorOf,
  t,
}: {
  week: WeekHours;
  onChange: (week: WeekHours) => void;
  errorOf: (day: number) => string | undefined;
  t: Messages;
}) {
  const ti = t.wizard.info;
  const on = week.days.flatMap((d, day) => (d.on ? [day] : []));
  const usual = usualHours(week);
  const allDay = isAllDay(usual);

  return (
    <fieldset className="flex min-w-0 flex-col gap-4">
      <legend className="font-medium">{ti.hoursTitle}</legend>
      <p className="mt-1 text-sm text-muted">{ti.hoursHint}</p>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((preset) => (
          <Button key={preset} variant="secondary" size="sm" onClick={() => onChange(withDays(week, PRESETS[preset]))}>
            {ti.presets[preset]}
          </Button>
        ))}
      </div>
      <DayChips label={ti.hoursTitle} value={on} onChange={(days) => onChange(withDays(week, days))} t={t} />

      {on.length > 0 && (
        <>
          {week.varied ? (
            <ul className="flex flex-col gap-3">
              {on.map((day) => (
                <li key={day} className="grid items-center gap-x-4 gap-y-1.5 sm:grid-cols-[120px_1fr]">
                  <span className="font-medium">{t.calendar.weekdays[day]}</span>
                  <Times
                    hours={week.days[day]}
                    prefix={`${t.calendar.weekdays[day]}: `}
                    onChange={(times) => onChange(withTimes(week, times, day))}
                    error={errorOf(day)}
                    t={t}
                  />
                </li>
              ))}
            </ul>
          ) : (
            !allDay && <Times hours={usual} onChange={(times) => onChange(withTimes(week, times))} error={errorOf(on[0])} t={t} />
          )}
          <div className="flex flex-wrap gap-x-7 gap-y-3">
            {!week.varied && <Checkbox label={ti.allDay} checked={allDay} onChange={(e) => onChange(withTimes(week, e.target.checked ? ALL_DAY : DAYTIME))} />}
            {on.length > 1 && <Checkbox label={ti.varied} checked={week.varied} onChange={(e) => onChange(withVaried(week, e.target.checked))} />}
          </div>
        </>
      )}
    </fieldset>
  );
}

function Times({
  hours,
  prefix = "",
  onChange,
  error,
  t,
}: {
  hours: DayHours;
  prefix?: string;
  onChange: (times: Partial<Pick<DayHours, "open" | "close">>) => void;
  error: string | undefined;
  t: Messages;
}) {
  const ti = t.wizard.info;
  const note = isAllDay(hours) ? ti.allDay : closesNextDay(hours) ? format(ti.nextDay, { time: hours.close }) : undefined;
  return (
    <div>
      <div className="flex max-w-sm items-center gap-2.5">
        <TimeSelect label={prefix + ti.opens} value={hours.open} onChange={(open) => onChange({ open })} invalid={Boolean(error)} />
        <span aria-hidden className="text-muted">
          –
        </span>
        <TimeSelect label={prefix + ti.closes} value={hours.close} onChange={(close) => onChange({ close })} invalid={Boolean(error)} />
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : (
        note && <p className="mt-1.5 text-sm text-muted">{note}</p>
      )}
    </div>
  );
}
