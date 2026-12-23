import "server-only";
import type { Types } from "mongoose";
import { messagesFor } from "@/i18n/dictionaries";
import { dayAndMonth, DEFAULT_DURATION_MINUTES, georgianNow, hasOpeningHours, mergeDays, openDays, stepsOf, toMinutes, type OpenTimes } from "@/lib/booking";
import { getServerEnv } from "@/lib/env";
import { websiteContentSchema, type LocalizedText } from "@/lib/site/content-schema";
import { customerBookingSchema, ownerBookingSchema, type BookingSettings } from "@/lib/validation/booking";
import type { BusinessInfoInput } from "@/lib/validation/website";
import { Booking, type BookingDoc } from "@/models/booking";
import { PublishedSite } from "@/models/published-site";
import { User } from "@/models/user";
import { Website, type WebsiteDoc } from "@/models/website";
import { ApiError, parseWith } from "@/server/api";
import { getMailer, type Mailer } from "@/server/email/mailer";
import { siteMessageEmail } from "@/server/email/templates";
import { isOnline } from "@/server/published-site";
import { isDuplicateKey } from "@/server/mongo-error";
import { assertWithinLimits, hashIp, isAutomated } from "@/server/site-messages";
import { getOwnedWebsite, toObjectId } from "@/server/websites";

type StoredWebsite = Pick<WebsiteDoc, "userId" | "businessName" | "booking" | "deployment"> & { _id: Types.ObjectId };

export interface BookableService {
  id: string;
  name: string;
  durationMinutes: number;
}

export interface StaffMember {
  id: string;
  name: string;
}

/** What a website offers for booking. */
interface Offer {
  services: BookableService[];
  staff: StaffMember[];
  hours: BusinessInfoInput["workingHours"];
}

export interface BookingItem {
  id: string;
  date: string;
  time: string;
  durationMinutes: number;
  service: string | null;
  staff: string | null;
  name: string;
  phone: string | null;
  message: string | null;
}

/** Null when the website does not take appointments. */
function toOffer(site: Pick<WebsiteDoc, "content" | "businessInfo" | "language">): Offer | null {
  const content = websiteContentSchema.safeParse(site.content);
  if (!content.success) return null;
  const { sections } = content.data;
  if (!sections.some((s) => s.type === "booking" && s.props.kind === "appointment")) return null;

  const items = sections.flatMap((s) => (s.type === "services" ? s.props.items : []));
  const members = sections.flatMap((s) => (s.type === "team" ? s.props.members : []));
  const nameOf = (name: LocalizedText) => name[site.language] ?? Object.values(name).find(Boolean) ?? "";
  return {
    staff: members.map((m) => ({ id: m.id, name: nameOf(m.name) })),
    services: items.map((item) => ({
      id: item.id,
      name: nameOf(item.name),
      durationMinutes: item.durationMinutes ?? DEFAULT_DURATION_MINUTES,
    })),
    hours: (site.businessInfo as BusinessInfoInput | undefined)?.workingHours ?? [],
  };
}

/** Customers can only book the services, people and hours they were shown. Null when the website is not published. */
async function loadPublishedOffer(websiteId: Types.ObjectId): Promise<Offer | null> {
  const site = await PublishedSite.findOne({ websiteId }, { content: 1, businessInfo: 1, language: 1 }).lean();
  return site && toOffer(site);
}

function settingsOf(site: Pick<StoredWebsite, "booking">): BookingSettings {
  return {
    capacity: site.booking?.capacity ?? 1,
    closedDates: [...(site.booking?.closedDates ?? [])],
    staff: (site.booking?.staff ?? []).map((s) => ({ id: s.id, services: [...s.services] })),
  };
}

/** The people who do a service, or null when the business takes bookings without naming anyone. */
function staffFor(site: StoredWebsite, offer: Offer, service: BookableService | null): StaffMember[] | null {
  const limits = new Map(settingsOf(site).staff.map((s) => [s.id, s.services]));
  const bookable = offer.staff.filter((m) => limits.get(m.id)?.length !== 0);
  if (bookable.length === 0) return null;
  return service ? bookable.filter((m) => limits.get(m.id)?.includes(service.id) ?? true) : bookable;
}

function pickService(offer: Offer, id: string | undefined): BookableService | null {
  if (offer.services.length === 0) return null;
  const service = offer.services.find((s) => s.id === id);
  if (!service) throw new ApiError("validation_failed", { service: ["required"] });
  return service;
}

const upcoming = (websiteId: Types.ObjectId) => ({ websiteId, status: "confirmed" as const, date: { $gte: georgianNow().date } });

/**
 * Visits booked before the business listed its team name nobody, so they block
 * everyone at that time; so do visits with a named person once no team is
 * listed. Better one free time too few than two customers at once.
 */
async function freeTimes(site: StoredWebsite, offer: Offer, service: BookableService | null, leadMinutes?: number): Promise<OpenTimes> {
  const { capacity, closedDates } = settingsOf(site);
  const visits = await Booking.find(upcoming(site._id), { date: 1, lane: 1, steps: 1, staffId: 1 }).lean();
  const common = { hours: offer.hours, durationMinutes: service?.durationMinutes, closedDates, leadMinutes };

  const people = staffFor(site, offer, service);
  if (!people) {
    const everyLane = Array.from({ length: capacity }, (_, lane) => lane);
    const taken = visits.flatMap((v) => (v.staffId ? everyLane.map((lane) => ({ ...v, lane })) : [v]));
    return { days: openDays({ ...common, taken, capacity }), staff: [] };
  }
  const staff = people.map(({ id }) => ({
    id,
    days: openDays({ ...common, taken: visits.filter((v) => !v.staffId || v.staffId === id).map((v) => ({ ...v, lane: 0 })) }),
  }));
  return { days: mergeDays(staff.map((s) => s.days)), staff };
}

/** Who could take the visit: the person asked for, or everyone free then, starting with the fewest visits that day. */
async function candidates(site: StoredWebsite, people: StaffMember[], free: OpenTimes, data: { staff?: string; date: string; time: string }): Promise<StaffMember[]> {
  if (data.staff && !people.some((p) => p.id === data.staff)) throw new ApiError("validation_failed", { staff: ["invalid"] });
  const able = people.filter(
    (p) =>
      (!data.staff || p.id === data.staff) &&
      free.staff.find((s) => s.id === p.id)?.days.some((d) => d.date === data.date && d.times.includes(data.time)),
  );
  if (able.length < 2) return able;
  const visits = await Booking.find({ ...upcoming(site._id), date: data.date }, { staffId: 1 }).lean();
  const load = (p: StaffMember) => visits.filter((v) => v.staffId === p.id).length;
  return able.sort((x, y) => load(x) - load(y));
}

/** Saves a visit with the first free person or lane, or reports the time as taken. */
async function reserve(
  site: StoredWebsite,
  offer: Offer,
  data: { service?: string; staff?: string; date: string; time: string; name: string; phone?: string; message?: string; ipHash?: string },
  leadMinutes?: number,
) {
  const service = pickService(offer, data.service);
  const taken = new ApiError("conflict", { reason: "time_taken" });
  const free = await freeTimes(site, offer, service, leadMinutes);
  if (!free.days.find((d) => d.date === data.date)?.times.includes(data.time)) throw taken;

  const durationMinutes = service?.durationMinutes ?? DEFAULT_DURATION_MINUTES;
  const booking = {
    websiteId: site._id,
    date: data.date,
    time: data.time,
    durationMinutes,
    steps: stepsOf(toMinutes(data.time), durationMinutes),
    service: service?.name,
    name: data.name,
    phone: data.phone,
    message: data.message,
    ipHash: data.ipHash,
  };
  const people = staffFor(site, offer, service);
  const places = people
    ? (await candidates(site, people, free, data)).map((p) => ({ staffId: p.id, staff: p.name, lane: 0 }))
    : Array.from({ length: settingsOf(site).capacity }, (_, lane) => ({ lane }));
  for (const place of places) {
    try {
      return await Booking.create({ ...booking, ...place });
    } catch (error) {
      // Someone has this place at that time: the unique index decides, so races cannot double-book.
      if (!isDuplicateKey(error)) throw error;
    }
  }
  throw taken;
}

async function loadOnline(websiteId: string): Promise<{ site: StoredWebsite; offer: Offer }> {
  const site = await Website.findById(toObjectId(websiteId), { userId: 1, businessName: 1, booking: 1, deployment: 1 }).lean();
  const offer = site && (await isOnline(site)) ? await loadPublishedOffer(site._id) : null;
  if (!site || !offer) throw new ApiError("not_found");
  return { site, offer };
}

/** Free times on a published website, for its visitors. */
export async function publicOpenTimes(websiteId: string, serviceId: string | undefined): Promise<OpenTimes> {
  const { site, offer } = await loadOnline(websiteId);
  return freeTimes(site, offer, pickService(offer, serviceId));
}

/** Books a visit for a customer and emails the owner. Spam is dropped silently, as in receiveSiteMessage. */
export async function bookVisit(
  websiteId: string,
  input: unknown,
  ip: string,
  mailer: Mailer = getMailer(),
): Promise<{ status: "booked" | "dropped"; staffId: string | null }> {
  const { site, offer } = await loadOnline(websiteId);
  const data = parseWith(customerBookingSchema, input);
  if (isAutomated(data)) return { status: "dropped", staffId: null };
  const ipHash = hashIp(ip);
  await assertWithinLimits(Booking, site._id, ipHash);
  const booking = await reserve(site, offer, { ...data, ipHash });

  // The visit is booked either way; a failed email must not undo it.
  const owner = await User.findById(site.userId, { email: 1, name: 1, locale: 1 }).lean();
  if (owner) {
    await mailer
      .send(
        siteMessageEmail(owner, {
          siteName: site.businessName,
          kind: "booked",
          fields: {
            name: booking.name,
            phone: booking.phone ?? undefined,
            service: booking.service ?? undefined,
            staff: booking.staff ?? undefined,
            date: dayAndMonth(booking.date, messagesFor(owner.locale)),
            time: booking.time,
            message: booking.message ?? undefined,
          },
          dashboardUrl: `${getServerEnv().BETTER_AUTH_URL}/dashboard/sites/${websiteId}/bookings`,
        }),
      )
      .catch((error: unknown) => console.error(`Could not email the owner of website ${websiteId}`, error));
  }
  return { status: "booked", staffId: booking.staffId ?? null };
}

// ------------------------------------------------------------------ owner

const ANY_TIME: Offer["hours"] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, closed: false, open: "00:00", close: "00:00" }));

/** The owner can write in visits before publishing, and at any time while no working hours are entered. */
function ownerOffer(site: WebsiteDoc, published: Offer | null): Offer | null {
  const draft = toOffer(site);
  const offer = published ?? draft;
  if (!offer) return null;
  const hours = [offer.hours, draft?.hours].find(hasOpeningHours) ?? ANY_TIME;
  return { ...offer, hours };
}

async function loadOwned(userId: string, websiteId: string): Promise<{ site: StoredWebsite; offer: Offer }> {
  const site = await getOwnedWebsite(userId, websiteId);
  const offer = ownerOffer(site, await loadPublishedOffer(site._id));
  if (!offer) throw new ApiError("conflict", { reason: "bookings_off" });
  return { site, offer };
}

/** The owner may book a visit that starts right away. */
const OWNER_LEAD_MINUTES = 0;

export async function ownerOpenTimes(userId: string, websiteId: string, serviceId: string | undefined): Promise<OpenTimes> {
  const { site, offer } = await loadOwned(userId, websiteId);
  return freeTimes(site, offer, pickService(offer, serviceId), OWNER_LEAD_MINUTES);
}

export async function addOwnerBooking(userId: string, websiteId: string, input: unknown): Promise<void> {
  const { site, offer } = await loadOwned(userId, websiteId);
  await reserve(site, offer, parseWith(ownerBookingSchema, input), OWNER_LEAD_MINUTES);
}

export async function cancelBooking(userId: string, websiteId: string, bookingId: string): Promise<void> {
  const site = await getOwnedWebsite(userId, websiteId);
  const result = await Booking.updateOne({ _id: toObjectId(bookingId), websiteId: site._id }, { $set: { status: "cancelled" } });
  if (result.matchedCount === 0) throw new ApiError("not_found");
}

function toItem(b: BookingDoc & { _id: Types.ObjectId }): BookingItem {
  return {
    id: String(b._id),
    date: b.date,
    time: b.time,
    durationMinutes: b.durationMinutes,
    service: b.service ?? null,
    staff: b.staff ?? null,
    name: b.name,
    phone: b.phone ?? null,
    message: b.message ?? null,
  };
}

/** Everything on the owner's bookings page. */
export async function getBookingsOverview(userId: string, websiteId: string) {
  const site = await getOwnedWebsite(userId, websiteId);
  const [published, bookings] = await Promise.all([
    loadPublishedOffer(site._id),
    Booking.find(upcoming(site._id)).sort({ date: 1, time: 1 }).lean(),
  ]);
  const offer = ownerOffer(site, published);
  return {
    businessName: site.businessName,
    /** Why customers cannot book yet, if they cannot. */
    missing: !published ? ("published" as const) : !hasOpeningHours(published.hours) ? ("hours" as const) : null,
    /** Whether the owner can write in visits; also before publishing. */
    canAdd: offer !== null,
    services: offer?.services ?? [],
    staff: offer?.staff ?? [],
    settings: settingsOf(site),
    bookings: bookings.map(toItem),
  };
}
