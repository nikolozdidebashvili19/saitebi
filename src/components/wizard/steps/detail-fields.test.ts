import { describe, expect, it } from "vitest";
import { businessDetailsSchema, EMPTY_DETAILS } from "@/lib/validation/details";
import { parsePrice, readDetails, weeklyClasses } from "./detail-fields";

const yoga = { name: "Yoga", instructor: "Ana", start: "18:00", end: "19:00" };

describe("class schedule", () => {
  it("shows a class held on several days once", () => {
    const schedule = [{ id: "a", day: 0, ...yoga }, { id: "b", day: 2, ...yoga }, { id: "c", day: 2, ...yoga, start: "08:00", end: "09:00" }];
    expect(weeklyClasses(schedule).map((c) => [c.id, c.days])).toEqual([["a", [0, 2]], ["c", [2]]]);
  });

  it("stores one valid entry for each ticked day", () => {
    const form = new FormData();
    form.append("schedule", "a");
    for (const [field, value] of Object.entries(yoga)) form.append(`schedule.a.${field}`, value);
    form.append("schedule.a.days", "0");
    form.append("schedule.a.days", "4");
    const { schedule } = businessDetailsSchema.parse(readDetails(form, ["schedule"], EMPTY_DETAILS));
    expect(schedule.map((e) => e.day)).toEqual([0, 4]);
    expect(schedule[0]).toMatchObject({ id: "a", ...yoga });
    expect(new Set(schedule.map((e) => e.id)).size).toBe(2);
  });
});

it("reads prices typed with a currency or a comma", () => {
  expect(parsePrice("25 ₾")).toBe(25);
  expect(parsePrice("12,50 ლარი")).toBe(12.5);
  expect(parsePrice("1 200")).toBe(1200);
  expect(parsePrice("ask")).toBeNaN();
});
