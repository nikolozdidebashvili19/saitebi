/** How free appointment times are worked out. Pure, so previews and the server give the same answer. */

import type { Messages } from "@/i18n/types";
import type { BusinessInfoInput } from "@/lib/validation/website";
import { closesNextDay } from "@/lib/working-hours";

type WorkingHours = NonNullable<BusinessInfoInput["workingHours"]>;

/** Bookings occupy whole steps, so two bookings overlap exactly when they share one. */
const STEP_MINUTES = 15;
const DAY_MINUTES = 24 * 60;
/** Customers are offered a start every half hour. */
const START_EVERY_MINUTES = 30;
export const BOOKING_DAYS_AHEAD = 30;
/** For services whose length the owner has not entered. */
export const DEFAULT_DURATION_MINUTES = 60;
/** Nobody can book a visit that starts sooner than this. */
export const LEAD_MINUTES = 60;

export interface OpenDay {
  /** YYYY-MM-DD in Georgia. */
  date: string;
  /** HH:MM start times that are free. */
  times: string[];
}

/** Free times with anyone, and with each team member who does the service. */
export interface OpenTimes {
  days: OpenDay[];
  staff: { id: string; days: OpenDay[] }[];
}

/** Time taken by a booking. `lane` tells apart customers served at the same time. */
export interface TakenTime {
  date: string;
  lane: number;
  steps: number[];
}

export const toMinutes = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

export function toTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** The numbers of the steps a visit occupies, counted from midnight. */
export function stepsOf(startMinutes: number, durationMinutes: number): number[] {
  const first = Math.floor(startMinutes / STEP_MINUTES);
  const end = Math.ceil((startMinutes + durationMinutes) / STEP_MINUTES);
  return Array.from({ length: end - first }, (_, i) => first + i);
}

/** Date and time in Georgia, which is always four hours ahead of UTC. */
export function georgianNow(now = new Date()): { date: string; minutes: number } {
  const local = new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString();
  return { date: local.slice(0, 10), minutes: toMinutes(local.slice(11, 16)) };
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** 0 is Monday, as in the owner's working hours. */
const weekday = (date: string): number => (new Date(date).getUTCDay() + 6) % 7;

export function hasOpeningHours(hours: WorkingHours | undefined): boolean {
  return (hours ?? []).some((h) => !h.closed && h.open && h.close);
}

/** The days with free times from today on. Days without any are left out. */
export function openDays({
  hours,
  durationMinutes = DEFAULT_DURATION_MINUTES,
  closedDates = [],
  taken = [],
  capacity = 1,
  leadMinutes = LEAD_MINUTES,
  now,
}: {
  hours: WorkingHours | undefined;
  durationMinutes?: number;
  closedDates?: string[];
  taken?: TakenTime[];
  capacity?: number;
  leadMinutes?: number;
  now?: Date;
}): OpenDay[] {
  const today = georgianNow(now);
  const occupied = new Set(taken.flatMap((b) => b.steps.map((step) => `${b.date} ${b.lane} ${step}`)));
  const lanes = Array.from({ length: capacity }, (_, lane) => lane);
  const days: OpenDay[] = [];

  for (let i = 0; i <= BOOKING_DAYS_AHEAD; i++) {
    const date = addDays(today.date, i);
    const day = hours?.find((h) => h.day === weekday(date));
    if (!day || day.closed || !day.open || !day.close || closedDates.includes(date)) continue;

    // Late hours are bookable until midnight.
    const close = closesNextDay(day) ? DAY_MINUTES : toMinutes(day.close);
    const times: string[] = [];
    for (let start = toMinutes(day.open); start + durationMinutes <= close; start += START_EVERY_MINUTES) {
      if (i === 0 && start < today.minutes + leadMinutes) continue;
      const steps = stepsOf(start, durationMinutes);
      if (lanes.some((lane) => steps.every((step) => !occupied.has(`${date} ${lane} ${step}`)))) times.push(toTime(start));
    }
    if (times.length > 0) days.push({ date, times });
  }
  return days;
}

/** Every date from one day to another. */
export function datesBetween(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date);
  return dates;
}

/** Sorted dates as unbroken stretches, so two weeks off read as one. */
export function dateRanges(dates: string[]): { from: string; to: string }[] {
  const ranges: { from: string; to: string }[] = [];
  for (const date of dates) {
    const last = ranges.at(-1);
    if (last && addDays(last.to, 1) === date) last.to = date;
    else ranges.push({ from: date, to: date });
  }
  return ranges;
}

/** The days and times on which at least one of these is free. */
export function mergeDays(lists: OpenDay[][]): OpenDay[] {
  const times = new Map<string, Set<string>>();
  for (const { date, times: free } of lists.flat()) times.set(date, new Set([...(times.get(date) ?? []), ...free]));
  return [...times].map(([date, free]) => ({ date, times: [...free].sort() })).sort((a, b) => a.date.localeCompare(b.date));
}

/** "დღეს", "ხვალ" or the weekday. */
export function dayName(date: string, t: Pick<Messages, "calendar">): string {
  const today = georgianNow().date;
  if (date === today) return t.calendar.today;
  return date === addDays(today, 1) ? t.calendar.tomorrow : t.calendar.weekdays[weekday(date)];
}

/** e.g. "23 დეკემბერი". Browsers often have no Georgian month names, so they come from the dictionary. */
export function dayAndMonth(date: string, t: Pick<Messages, "calendar">): string {
  return `${Number(date.slice(8))} ${t.calendar.months[Number(date.slice(5, 7)) - 1]}`;
}
