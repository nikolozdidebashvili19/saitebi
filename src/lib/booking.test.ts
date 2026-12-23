import { describe, expect, it } from "vitest";
import { dateRanges, datesBetween, BOOKING_DAYS_AHEAD, georgianNow, openDays, stepsOf } from "./booking";

// Wednesday 23 December 2026, 11:10 in Georgia.
const now = new Date("2026-12-23T07:10:00Z");
const hours = [
  { day: 2, closed: false, open: "10:00", close: "14:00" },
  { day: 3, closed: false, open: "10:00", close: "12:00" },
  { day: 4, closed: true },
];
const on = (date: string, options: Partial<Parameters<typeof openDays>[0]> = {}) =>
  openDays({ hours, now, ...options }).find((d) => d.date === date)?.times;

describe("free booking times", () => {
  it("uses the date in Georgia, not in UTC", () => {
    expect(georgianNow(new Date("2026-12-23T21:30:00Z"))).toEqual({ date: "2026-12-24", minutes: 90 });
  });

  it("offers half-hour starts that end by closing time", () => {
    expect(on("2026-12-24")).toEqual(["10:00", "10:30", "11:00"]);
    expect(on("2026-12-24", { durationMinutes: 90 })).toEqual(["10:00", "10:30"]);
    expect(on("2026-12-24", { durationMinutes: 150 })).toBeUndefined();
  });

  it("leaves out times that have passed or start too soon", () => {
    expect(on("2026-12-23")).toEqual(["12:30", "13:00"]);
    expect(on("2026-12-23", { leadMinutes: 0 })).toEqual(["11:30", "12:00", "12:30", "13:00"]);
  });

  it("only includes open weekdays that are not days off, within the booking window", () => {
    const days = openDays({ hours, now, closedDates: ["2026-12-24"] }).map((d) => d.date);
    expect(days).toEqual(["2026-12-23", "2026-12-30", "2026-12-31", "2027-01-06", "2027-01-07", "2027-01-13", "2027-01-14", "2027-01-20", "2027-01-21"]);
    expect(BOOKING_DAYS_AHEAD).toBe(30);
    expect(openDays({ hours: [], now })).toEqual([]);
  });

  it("leaves out occupied times until every customer place is taken", () => {
    const visit = (lane: number) => ({ date: "2026-12-24", lane, steps: stepsOf(10 * 60, 40) });
    // 10:00 for 40 minutes occupies up to 10:45.
    expect(on("2026-12-24", { taken: [visit(0)] })).toEqual(["11:00"]);
    expect(on("2026-12-24", { taken: [visit(0)], capacity: 2 })).toEqual(["10:00", "10:30", "11:00"]);
    expect(on("2026-12-24", { taken: [visit(0), visit(1)], capacity: 2 })).toEqual(["11:00"]);
  });
});

describe("days off", () => {
  it("covers every day of a holiday, across months", () => {
    expect(datesBetween("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(datesBetween("2026-12-30", "2026-12-30")).toEqual(["2026-12-30"]);
  });

  it("shows days in a row as one stretch", () => {
    expect(dateRanges(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-07"])).toEqual([
      { from: "2026-12-30", to: "2027-01-01" },
      { from: "2027-01-07", to: "2027-01-07" },
    ]);
    expect(dateRanges([])).toEqual([]);
  });
});

it("offers times until midnight when closing after it", () => {
  const late = [{ day: 3, closed: false, open: "22:00", close: "02:00" }];
  const [thursday] = openDays({ hours: late, now: new Date("2026-12-23T08:00:00Z") });
  expect(thursday).toEqual({ date: "2026-12-24", times: ["22:00", "22:30", "23:00"] });
});
