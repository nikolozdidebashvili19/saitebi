import { Types } from "mongoose";
import { describe, expect, it, vi } from "vitest";
import { Booking } from "@/models/booking";
import { Media } from "@/models/media";
import { Website } from "@/models/website";
import { ApiError } from "@/server/api";
import type { SessionUser } from "@/server/access";
import { setupTestDatabase } from "@/test/mongo";

// Only the session is faked. Real routes, found automatically: a new one fails here until it is listed below.
let currentUser: SessionUser | null = null;
vi.mock("@/server/session", () => ({
  requireUser: async () => {
    if (!currentUser) throw new ApiError("unauthorized");
    return currentUser;
  },
}));
vi.mock("@/server/storage", () => ({ getStorage: () => ({ put: async () => {}, delete: async () => {}, publicUrl: (k: string) => k }) }));
// Payments are set up, but asking the provider about someone else's website would be a leak: every call fails the test.
vi.mock("@/server/billing/dodo", () => ({
  getPaymentProvider: () => new Proxy({ name: "test" }, { get: (target, key) => (key === "name" ? target.name : () => expect.unreachable(`provider.${String(key)}`)) }),
}));

type Handler = (request: Request, context: unknown) => Promise<Response>;
const routes = import.meta.glob<Record<string, Handler>>("./[[]id[]]/**/route.ts");

const oid = () => new Types.ObjectId().toString();
const photo = new FormData();
photo.append("role", "logo");
photo.append("file", new File([new Uint8Array(10)], "x.png"));

/** A valid request for every route and method, so only the ownership check can refuse it. */
const BODIES: Record<string, object | FormData | null> = {
  "GET /": null,
  "PATCH /": { businessName: "pwned" },
  "DELETE /": null,
  "GET /ai-edit": null,
  "POST /ai-edit": { instruction: "shorter title", selection: ["hero"], baseRevision: 0 },
  "GET /bookings": null,
  "POST /bookings": { name: "Nino", date: "2030-01-07", time: "10:00" },
  "DELETE /bookings/[bookingId]": null,
  "PUT /content": { content: {}, baseRevision: 0 },
  "POST /generate": null,
  "PATCH /messages/[messageId]": { read: true },
  "GET /media": null,
  "POST /media": photo,
  "PATCH /media/[mediaId]": { alt: "pwned" },
  "DELETE /media/[mediaId]": null,
  "PUT /media/order": { role: "gallery", ids: [oid()] },
  "POST /publish": { subdomain: "stolen-site" },
  "DELETE /publish": null,
  "POST /subscription": { agreed: true },
  "PATCH /subscription": { cancelAtPeriodEnd: true },
  "POST /subscription/manage": { page: "card" },
  "GET /versions": null,
  "POST /versions/[version]/restore": { baseRevision: 0 },
};
/** Answers with a page address, not data; the billing tests cover its owner check. */
const REDIRECT_ONLY = "GET /subscription/return";

async function handlers() {
  const found: [string, Handler][] = [];
  for (const [file, load] of Object.entries(routes)) {
    const path = file.replace("./[id]", "").replace(/\/route\.ts$/, "") || "/";
    for (const [method, handler] of Object.entries(await load())) if (/^(GET|POST|PUT|PATCH|DELETE)$/.test(method)) found.push([`${method} ${path}`, handler]);
  }
  return found.filter(([name]) => name !== REDIRECT_ONLY);
}

function request(name: string): Request {
  const method = name.split(" ")[0];
  const body = BODIES[name];
  if (body instanceof FormData) return new Request("http://test", { method, body, headers: { "content-length": "500" } });
  return new Request("http://test", { method, ...(body && { body: JSON.stringify(body) }) });
}

const user = (id: string): SessionUser => ({ id, email: "x@x.ge", name: "x", emailVerified: true, role: "user", status: "active", locale: "ka" });

setupTestDatabase();

describe("website routes", () => {
  it("are all listed here", async () => {
    expect((await handlers()).map(([name]) => name).sort()).toEqual(Object.keys(BODIES).sort());
  });

  it("refuse signed-out visitors and hide other people's websites, changing nothing", async () => {
    const owner = oid();
    const site = await Website.create({ userId: owner, businessName: "სალონი", businessType: "beauty_salon" });
    const media = await Media.create({
      userId: owner, websiteId: site._id, storageKey: "k", url: "u", widths: [640], role: "gallery", mimeType: "image/webp", sizeBytes: 1, width: 640, height: 480, order: 0,
    });
    const params = Promise.resolve({ id: String(site._id), mediaId: String(media._id), bookingId: oid(), messageId: oid(), version: "1" });
    const before = JSON.stringify([await Website.find().lean(), await Media.find().lean()]);

    for (const [name, handler] of await handlers()) {
      currentUser = null;
      expect((await handler(request(name), { params })).status, `${name}, signed out`).toBe(401);
      currentUser = user(oid());
      expect((await handler(request(name), { params })).status, `${name}, someone else`).toBe(404);
    }
    expect(JSON.stringify([await Website.find().lean(), await Media.find().lean()])).toBe(before);
    expect(await Booking.countDocuments()).toBe(0);
  });
});
