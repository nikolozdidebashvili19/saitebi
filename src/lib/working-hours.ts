import type { BusinessInfoInput } from "@/lib/validation/website";

type SavedHours = NonNullable<BusinessInfoInput["workingHours"]>;
type Times = { open?: string | null; close?: string | null };

export interface DayHours {
  on: boolean;
  open: string;
  close: string;
}

/** Opening hours as the owner sets them: the days they work, usually all with the same times. */
export interface WeekHours {
  /** Monday first. */
  days: DayHours[];
  /** Days have times of their own. */
  varied: boolean;
}

const MIDNIGHT = "00:00";
const USUAL = { open: "10:00", close: "19:00" };

/** From midnight to midnight. */
export const isAllDay = (h: Times): boolean => h.open === MIDNIGHT && h.close === MIDNIGHT;

/** Closes at midnight or later, on the next calendar day. */
export const closesNextDay = (h: Times): boolean => Boolean(h.open && h.close && h.close <= h.open);

export function weekFromSaved(saved: readonly ({ day: number; closed: boolean } & Times)[]): WeekHours {
  const open = saved.filter((h) => !h.closed && h.open && h.close).sort((a, b) => a.day - b.day);
  const usual = { open: open[0]?.open ?? USUAL.open, close: open[0]?.close ?? USUAL.close };
  return {
    days: Array.from({ length: 7 }, (_, day) => {
      const own = open.find((h) => h.day === day);
      return { on: Boolean(own), open: own?.open ?? usual.open, close: own?.close ?? usual.close };
    }),
    varied: open.some((h) => h.open !== usual.open || h.close !== usual.close),
  };
}

/** What is stored: every day of the week, or nothing while the owner has not picked any. */
export function weekToSaved({ days }: WeekHours): SavedHours {
  if (!days.some((d) => d.on)) return [];
  return days.map(({ on, open, close }, day) => (on ? { day, closed: false, open, close } : { day, closed: true }));
}

/** The times shown when all days share them. */
export function usualHours({ days }: WeekHours): DayHours {
  return days.find((d) => d.on) ?? days[0];
}

export function withDays(week: WeekHours, on: readonly number[]): WeekHours {
  const { open, close } = usualHours(week);
  return {
    ...week,
    // A newly opened day starts with the usual times.
    days: week.days.map((d, day) => (on.includes(day) ? (d.on ? d : { on: true, open, close }) : { ...d, on: false })),
  };
}

/** New times for one day, or for the whole week. */
export function withTimes(week: WeekHours, times: Partial<Pick<DayHours, "open" | "close">>, day?: number): WeekHours {
  return { ...week, days: week.days.map((d, i) => (day === undefined || day === i ? { ...d, ...times } : d)) };
}

export function withVaried(week: WeekHours, varied: boolean): WeekHours {
  const { open, close } = usualHours(week);
  return varied ? { ...week, varied } : { ...withTimes(week, { open, close }), varied };
}

/** Open days next to each other with the same times, as one line of a short summary. */
export function groupOpenDays(saved: readonly ({ day: number; closed: boolean } & Times)[]): { from: number; to: number; open: string; close: string }[] {
  const groups: { from: number; to: number; open: string; close: string }[] = [];
  for (const { day, closed, open, close } of [...saved].sort((a, b) => a.day - b.day)) {
    if (closed || !open || !close) continue;
    const last = groups.at(-1);
    if (last && last.to === day - 1 && last.open === open && last.close === close) last.to = day;
    else groups.push({ from: day, to: day, open, close });
  }
  return groups;
}
