import { describe, expect, it } from "vitest";
import { businessInfoSchema } from "@/lib/validation/website";
import { closesNextDay, groupOpenDays, isAllDay, weekFromSaved, weekToSaved, withDays, withTimes, withVaried } from "./working-hours";

const empty = weekFromSaved([]);

describe("opening hours of a week", () => {
  it("stores nothing until a day is picked", () => {
    expect(weekToSaved(empty)).toEqual([]);
  });

  it("gives every picked day the same times and closes the rest", () => {
    const saved = weekToSaved(withTimes(withDays(empty, [0, 1, 2, 3, 4]), { open: "09:30" }));
    expect(saved).toHaveLength(7);
    expect(saved[4]).toEqual({ day: 4, closed: false, open: "09:30", close: "19:00" });
    expect(saved[5]).toEqual({ day: 5, closed: true });
    expect(businessInfoSchema.safeParse({ workingHours: saved }).success).toBe(true);
  });

  it("reads back what was stored, including a shorter Saturday", () => {
    const week = withTimes(withVaried(withDays(empty, [0, 5]), true), { close: "15:00" }, 5);
    const again = weekFromSaved(weekToSaved(week));
    expect(again.varied).toBe(true);
    expect(weekToSaved(again)).toEqual(weekToSaved(week));
  });

  it("goes back to one set of times when days stop differing", () => {
    const week = withTimes({ ...withDays(empty, [0, 5]), varied: true }, { close: "15:00" }, 5);
    expect(weekToSaved(withVaried(week, false))[5]).toMatchObject({ close: "19:00" });
  });

  it("opens a new day with the usual times", () => {
    const week = withTimes(withDays(empty, [0]), { open: "08:00", close: "16:00" });
    expect(withDays(week, [0, 6]).days[6]).toEqual({ on: true, open: "08:00", close: "16:00" });
  });

  it("tells apart the day, late nights and around the clock", () => {
    expect(closesNextDay({ open: "10:00", close: "19:00" })).toBe(false);
    expect(closesNextDay({ open: "18:00", close: "02:00" })).toBe(true);
    expect(isAllDay({ open: "00:00", close: "00:00" })).toBe(true);
    expect(isAllDay({ open: "18:00", close: "00:00" })).toBe(false);
  });

  it("sums up neighboring days with the same times, across closed ones", () => {
    const day = (n: number, open: string, close: string) => ({ day: n, closed: false, open, close });
    expect(groupOpenDays([day(1, "10:00", "20:00"), day(0, "10:00", "20:00"), { day: 2, closed: true }, day(3, "10:00", "20:00"), day(4, "12:00", "20:00")])).toEqual([
      { from: 0, to: 1, open: "10:00", close: "20:00" },
      { from: 3, to: 3, open: "10:00", close: "20:00" },
      { from: 4, to: 4, open: "12:00", close: "20:00" },
    ]);
  });
});
