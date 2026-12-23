import { describe, expect, it } from "vitest";
import { businessDetailsSchema } from "./validation/details";
import { businessInfoSchema } from "./validation/website";
import { canOpenStep, detailFormsFor, detailRows, nextStep, phaseIndex, previousStep, resumeStep, WIZARD_PHASES, WIZARD_STEPS } from "./wizard";

describe("wizard steps", () => {
  it("move forward and back in order", () => {
    expect(nextStep("business")).toBe("info");
    expect(nextStep("review")).toBeNull();
    expect(previousStep("business")).toBeNull();
    expect(previousStep("review")).toBe("design");
  });

  it("resume at the first unfinished step and never jump ahead", () => {
    expect(resumeStep(0)).toBe("business");
    expect(resumeStep(3)).toBe("features"); // details are filled in on the features page
    expect(resumeStep(4)).toBe("photos");
    expect(resumeStep(99)).toBe("review");
    expect(canOpenStep("photos", 4)).toBe(true);
    expect(canOpenStep("template", 4)).toBe(false);
  });

  it("belong to phases in the same order", () => {
    expect(WIZARD_PHASES.flatMap((phase) => phase.steps)).toEqual([...WIZARD_STEPS]);
    expect(phaseIndex("details")).toBe(1);
    expect(phaseIndex("review")).toBe(4);
  });

  it("show detail forms only for selected features", () => {
    expect(detailFormsFor(["about", "contact"])).toEqual([]);
    expect(detailFormsFor(["pricing", "team", "table_reservations"])).toEqual(["services", "team", "booking"]);
    expect(detailFormsFor(["training_programs", "class_schedule"])).toEqual(["services", "schedule"]);
  });
});

describe("choices with details", () => {
  it("joins features that are filled in with the same form and leaves out the rest", () => {
    expect(detailRows(["memberships", "training_programs", "team", "services", "map", "faq"])).toEqual([
      { form: "memberships", features: ["memberships"] },
      { form: "services", features: ["training_programs", "services"] },
      { form: "team", features: ["team"] },
      { form: "faq", features: ["faq"] },
    ]);
  });
});

describe("business info validation", () => {
  it("treats blank fields as not provided", () => {
    const parsed = businessInfoSchema.parse({ phone: "", email: " ", address: "", workingHours: [], socialLinks: [] });
    expect(parsed.phone).toBeUndefined();
    expect(parsed.email).toBeUndefined();
  });

  it("rejects bad phones, emails and half-filled hours with readable codes", () => {
    const result = businessInfoSchema.safeParse({
      phone: "call me",
      email: "nope",
      workingHours: [{ day: 0, closed: false, open: "10:00", close: "" }, { day: 1, closed: false, open: "18:00", close: "18:00" }],
    });
    const messages = result.success ? [] : result.error.issues.map((i) => i.message);
    expect(messages).toEqual(expect.arrayContaining(["invalid_phone", "invalid_email", "hours_required", "same_times"]));
  });

  it("allows closed days without times and rejects the same day twice", () => {
    expect(businessInfoSchema.safeParse({ workingHours: [{ day: 6, closed: true }] }).success).toBe(true);
    expect(businessInfoSchema.safeParse({ workingHours: [{ day: 5, open: "18:00", close: "02:00" }, { day: 6, open: "00:00", close: "00:00" }] }).success).toBe(true);
    const twice = businessInfoSchema.safeParse({ workingHours: [{ day: 6, closed: true }, { day: 6, closed: true }] });
    expect(twice.success).toBe(false);
  });
});

describe("business details validation", () => {
  it("accepts blank optional numbers and keeps Georgian text", () => {
    const parsed = businessDetailsSchema.parse({
      services: [{ id: "s1", name: "წარბების კორექცია", description: "", price: "", durationMinutes: "" }],
    });
    expect(parsed.services[0]).toMatchObject({ name: "წარბების კორექცია", priceFrom: false });
    expect(parsed.services[0].price).toBeUndefined();
  });

  it("rejects non-numeric prices instead of dropping them", () => {
    const result = businessDetailsSchema.safeParse({ services: [{ id: "s1", name: "x", price: "ten" }] });
    expect(result.success).toBe(false);
  });

  it("rejects classes that end before they start and unsafe item ids", () => {
    expect(
      businessDetailsSchema.safeParse({ schedule: [{ id: "c1", day: 0, start: "19:00", end: "18:00", name: "Yoga" }] }).success,
    ).toBe(false);
    expect(businessDetailsSchema.safeParse({ faq: [{ id: "<script>", question: "q", answer: "a" }] }).success).toBe(false);
  });
});
