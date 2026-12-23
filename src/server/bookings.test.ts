import { Types } from "mongoose";
import { beforeEach, describe, expect, it } from "vitest";
import { assembleSite, planContent } from "@/lib/site/assemble";
import { Booking } from "@/models/booking";
import { PublishedSite } from "@/models/published-site";
import { Subscription } from "@/models/subscription";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import { setupTestDatabase } from "@/test/mongo";
import { salonBlueprint, salonCopy, salonMedia, salonSource } from "@/test/site-fixtures";
import { addOwnerBooking, bookVisit, cancelBooking, getBookingsOverview, ownerOpenTimes, publicOpenTimes } from "./bookings";
import type { EmailMessage, Mailer } from "./email/mailer";
import { deleteOwnedWebsite, updateOwnedWebsite } from "./websites";

setupTestDatabase();

let sent: EmailMessage[];
const mailer: Mailer = { send: async (m) => void sent.push(m) };
beforeEach(() => {
  sent = [];
});

/** A salon with a 45-minute service (s1) and one without a length (s2), open every day. */
async function salon({ published = true, paid = true, hours = true, team = [] as { id: string; name: string }[] } = {}) {
  const owner = await User.create({ email: "owner@example.test", name: "ნინო", locale: "ka" });
  const website = await Website.create({ userId: owner._id, businessName: "სალონი ნინო", businessType: "beauty_salon" });
  if (paid) await Subscription.create({ websiteId: website._id, userId: owner._id, provider: "test", status: "active", priceMinor: 5000 });
  if (published) {
    const source = salonSource();
    source.details.team.push(...team);
    const content = assembleSite(planContent(salonBlueprint(), source, salonMedia()), source, salonMedia(), salonCopy());
    await PublishedSite.create({
      websiteId: website._id,
      businessName: "სალონი ნინო",
      businessType: "beauty_salon",
      language: "ka",
      businessInfo: { workingHours: hours ? [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, closed: false, open: "10:00", close: "20:00" })) : [] },
      content,
      versionNumber: 1,
      fingerprint: "x",
      publishedAt: new Date(),
    });
  }
  return { id: String(website._id), owner: String(owner._id) };
}

/** The second open day, so the current time of day never matters. */
const dayOf = async (id: string) => (await publicOpenTimes(id, "s1")).days[1].date;
const visit = (date: string, more = {}) => ({ service: "s1", date, time: "12:00", name: "ანა", phone: "599112233", elapsedMs: 15_000, ...more });
const timesOn = async (id: string, date: string) => (await publicOpenTimes(id, "s1")).days.find((d) => d.date === date)?.times ?? [];

describe("booking a visit", () => {
  it("reserves the time and emails the owner", async () => {
    const { id, owner } = await salon();
    const date = await dayOf(id);
    expect(await timesOn(id, date)).toContain("12:00");
    expect(await bookVisit(id, visit(date), "203.0.113.7", mailer)).toMatchObject({ status: "booked" });

    const times = await timesOn(id, date);
    expect(times).not.toContain("11:30");
    expect(times).not.toContain("12:00");
    expect(times).not.toContain("12:30");
    expect(times).toContain("11:00");
    expect(times).toContain("13:00");

    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("owner@example.test");
    expect(sent[0].text).toContain("თმის შეჭრა");
    expect(sent[0].text).toContain(`/dashboard/sites/${id}/bookings`);
    const { bookings } = await getBookingsOverview(owner, id);
    expect(bookings).toMatchObject([{ date, time: "12:00", durationMinutes: 45, service: "თმის შეჭრა", name: "ანა", phone: "599112233" }]);
    expect(JSON.stringify(await Booking.findOne().lean())).not.toContain("203.0.113.7");
  });

  it("gives one time to one customer, even when several ask at the same moment", async () => {
    const { id, owner } = await salon();
    const date = await dayOf(id);
    const attempt = () => Promise.allSettled([1, 2, 3, 4, 5].map((n) => bookVisit(id, visit(date), `203.0.113.${n}`, mailer)));
    const results = await attempt();
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    for (const r of results) if (r.status === "rejected") expect(r.reason).toMatchObject({ code: "conflict", details: { reason: "time_taken" } });

    // Without named people, and with room for three at once.
    await Booking.deleteMany({});
    await updateOwnedWebsite(owner, id, { booking: { capacity: 3, closedDates: [], staff: [{ id: "m1", services: [] }] } });
    expect((await attempt()).filter((r) => r.status === "fulfilled")).toHaveLength(3);
    expect((await publicOpenTimes(id, "s1")).staff).toEqual([]);
  });

  it("refuses times that are not offered", async () => {
    const { id, owner } = await salon();
    const date = await dayOf(id);
    for (const more of [{ time: "09:00" }, { time: "19:30" }, { time: "12:10" }, { date: "2020-01-01" }, { date: "2099-01-01" }]) {
      await expect(bookVisit(id, visit(date, more), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "conflict" });
    }
    await updateOwnedWebsite(owner, id, { booking: { capacity: 1, closedDates: [date], staff: [] } });
    await expect(bookVisit(id, visit(date), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "conflict" });
    await expect(bookVisit(id, visit(date, { service: "nope" }), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "validation_failed" });
    await expect(bookVisit(id, visit(date, { phone: "" }), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "validation_failed" });
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("works only on websites that are online, and offers nothing without opening hours", async () => {
    for (const options of [{ published: false }, { paid: false }]) {
      const { id } = await salon(options);
      await expect(publicOpenTimes(id, "s1")).rejects.toMatchObject({ code: "not_found" });
      await expect(bookVisit(id, visit("2027-01-10"), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "not_found" });
      await User.deleteMany({});
    }
    const { id, owner } = await salon({ hours: false });
    expect((await publicOpenTimes(id, "s1")).days).toEqual([]);
    expect((await getBookingsOverview(owner, id)).missing).toBe("hours");
  });

  it("drops spam and limits bookings per sender", async () => {
    const { id } = await salon();
    const date = await dayOf(id);
    expect(await bookVisit(id, visit(date, { company: "ACME" }), "1.1.1.1", mailer)).toMatchObject({ status: "dropped" });
    expect(await bookVisit(id, visit(date, { elapsedMs: 200 }), "1.1.1.1", mailer)).toMatchObject({ status: "dropped" });
    expect(await Booking.countDocuments()).toBe(0);
    for (const time of ["10:00", "11:00", "12:00", "13:00", "14:00"]) await bookVisit(id, visit(date, { time }), "1.1.1.1", mailer);
    await expect(bookVisit(id, visit(date, { time: "15:00" }), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("keeps the booking when the owner email fails", async () => {
    const { id } = await salon();
    const failing: Mailer = { send: async () => Promise.reject(new Error("resend down")) };
    expect(await bookVisit(id, visit(await dayOf(id)), "1.1.1.1", failing)).toMatchObject({ status: "booked" });
  });
});

describe("choosing a specialist", () => {
  /** m1 cuts hair (s1); m2 does nails (s2). */
  async function twoSpecialists() {
    const s = await salon({ team: [{ id: "m2", name: "მარიამი" }] });
    await updateOwnedWebsite(s.owner, s.id, { booking: { capacity: 1, closedDates: [], staff: [{ id: "m1", services: ["s1"] }, { id: "m2", services: ["s2"] }] } });
    return { ...s, date: await dayOf(s.id) };
  }
  const freeWith = async (id: string, service: string, staff: string, date: string) =>
    (await publicOpenTimes(id, service)).staff.find((x) => x.id === staff)?.days.find((d) => d.date === date)?.times ?? [];

  it("offers only the people who do the service", async () => {
    const { id, date } = await twoSpecialists();
    expect((await publicOpenTimes(id, "s1")).staff.map((x) => x.id)).toEqual(["m1"]);
    expect((await publicOpenTimes(id, "s2")).staff.map((x) => x.id)).toEqual(["m2"]);
    await expect(bookVisit(id, visit(date, { staff: "m2" }), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "validation_failed", details: { staff: ["invalid"] } });
    await expect(bookVisit(id, visit(date, { staff: "nobody" }), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "validation_failed" });
  });

  it("lets two specialists work at the same time, and tells the owner who is booked", async () => {
    const { id, owner, date } = await twoSpecialists();
    expect(await bookVisit(id, visit(date, { staff: "m1" }), "1.1.1.1", mailer)).toEqual({ status: "booked", staffId: "m1" });
    expect(await freeWith(id, "s2", "m2", date)).toContain("12:00");
    await bookVisit(id, visit(date, { staff: "m2", service: "s2" }), "1.1.1.2", mailer);
    await expect(bookVisit(id, visit(date, { staff: "m1" }), "1.1.1.3", mailer)).rejects.toMatchObject({ code: "conflict" });
    expect((await getBookingsOverview(owner, id)).bookings.map((b) => b.staff).sort()).toEqual(["მარიამი", "ნინო"]);
    expect(sent[1].text).toContain("სპეციალისტი: მარიამი");
  });

  it("without a preference, gives simultaneous customers different people and never the same one twice", async () => {
    const { id } = await salon({ team: [{ id: "m2", name: "მარიამი" }] });
    const date = await dayOf(id);
    const results = await Promise.allSettled([1, 2, 3, 4].map((n) => bookVisit(id, visit(date), `1.1.1.${n}`, mailer)));
    expect(results.flatMap((r) => (r.status === "fulfilled" ? [r.value.staffId] : [])).sort()).toEqual(["m1", "m2"]);
    // The next one goes to whoever has fewer visits that day.
    await bookVisit(id, visit(date, { staff: "m1", time: "15:00" }), "1.1.1.5", mailer);
    expect(await bookVisit(id, visit(date, { time: "17:00" }), "1.1.1.6", mailer)).toMatchObject({ staffId: "m2" });
  });

  it("offers no times for a service nobody does", async () => {
    const { id, owner } = await twoSpecialists();
    await updateOwnedWebsite(owner, id, { booking: { capacity: 1, closedDates: [], staff: [{ id: "m1", services: ["s2"] }, { id: "m2", services: ["s2"] }] } });
    expect(await publicOpenTimes(id, "s1")).toEqual({ days: [], staff: [] });
  });

  it("keeps earlier visits without a name, and named visits after the team is gone, from being double-booked", async () => {
    const { id, owner } = await salon();
    const date = await dayOf(id);
    const nobody = { capacity: 2, closedDates: [], staff: [{ id: "m1", services: [] }] };
    await updateOwnedWebsite(owner, id, { booking: nobody });
    await bookVisit(id, visit(date), "1.1.1.1", mailer);
    await updateOwnedWebsite(owner, id, { booking: { ...nobody, staff: [] } });
    expect(await freeWith(id, "s1", "m1", date)).not.toContain("12:00");
    await bookVisit(id, visit(date, { staff: "m1", time: "15:00" }), "1.1.1.2", mailer);
    await updateOwnedWebsite(owner, id, { booking: nobody });
    expect(await timesOn(id, date)).not.toContain("15:00");
  });
});

describe("the owner's bookings", () => {
  it("lets the owner add a visit without a phone, and cancel it to free the time", async () => {
    const { id, owner } = await salon();
    const date = await dayOf(id);
    await addOwnerBooking(owner, id, visit(date, { phone: "" }));
    await expect(bookVisit(id, visit(date), "1.1.1.1", mailer)).rejects.toMatchObject({ code: "conflict" });

    const [booking] = (await getBookingsOverview(owner, id)).bookings;
    await cancelBooking(owner, id, booking.id);
    expect((await getBookingsOverview(owner, id)).bookings).toEqual([]);
    expect(await bookVisit(id, visit(date), "1.1.1.1", mailer)).toMatchObject({ status: "booked" });
  });

  it("lets the owner add visits before publishing, and before entering working hours", async () => {
    const { id, owner } = await salon({ published: false });
    await expect(ownerOpenTimes(owner, id, "s1")).rejects.toMatchObject({ code: "conflict", details: { reason: "bookings_off" } });
    expect(await getBookingsOverview(owner, id)).toMatchObject({ canAdd: false, missing: "published" });

    const source = salonSource();
    const content = assembleSite(planContent(salonBlueprint(), source, salonMedia()), source, salonMedia(), salonCopy());
    await Website.updateOne({ _id: id }, { content });
    const anyTime = (await ownerOpenTimes(owner, id, "s1")).days[1];
    expect(anyTime.times[0]).toBe("00:00");

    const workingHours = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, closed: false, open: "10:00", close: "20:00" }));
    await Website.updateOne({ _id: id }, { "businessInfo.workingHours": workingHours });
    const { date, times } = (await ownerOpenTimes(owner, id, "s1")).days[1];
    expect(times[0]).toBe("10:00");

    await addOwnerBooking(owner, id, visit(date));
    await expect(addOwnerBooking(owner, id, visit(date))).rejects.toMatchObject({ code: "conflict", details: { reason: "time_taken" } });
    const overview = await getBookingsOverview(owner, id);
    expect(overview).toMatchObject({ canAdd: true, missing: "published" });
    expect(overview.bookings).toMatchObject([{ date, time: "12:00", name: "ანა" }]);
    await expect(publicOpenTimes(id, "s1")).rejects.toMatchObject({ code: "not_found" });
  });

  it("hides one owner's bookings from another", async () => {
    const { id, owner } = await salon();
    const date = await dayOf(id);
    await bookVisit(id, visit(date), "1.1.1.1", mailer);
    const [booking] = (await getBookingsOverview(owner, id)).bookings;
    const stranger = String(new Types.ObjectId());
    const own = await Website.create({ userId: stranger, businessName: "სხვა", businessType: "beauty_salon" });

    for (const attempt of [
      () => getBookingsOverview(stranger, id),
      () => ownerOpenTimes(stranger, id, "s1"),
      () => addOwnerBooking(stranger, id, visit(date, { time: "15:00" })),
      () => cancelBooking(stranger, id, booking.id),
      // Through a website of their own.
      () => cancelBooking(stranger, String(own._id), booking.id),
      () => updateOwnedWebsite(stranger, id, { booking: { capacity: 9, closedDates: [], staff: [] } }),
    ]) {
      await expect(attempt()).rejects.toMatchObject({ code: "not_found" });
    }
    expect(await Booking.countDocuments({ status: "confirmed" })).toBe(1);
  });

  it("deletes bookings with their website", async () => {
    const { id, owner } = await salon();
    await bookVisit(id, visit(await dayOf(id)), "1.1.1.1", mailer);
    await Subscription.deleteMany({});
    await deleteOwnedWebsite(owner, id);
    expect(await Booking.countDocuments()).toBe(0);
  });
});
