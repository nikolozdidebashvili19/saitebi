import { Types } from "mongoose";
import { beforeEach, describe, expect, it } from "vitest";
import { PublishedSite } from "@/models/published-site";
import { SiteMessage } from "@/models/site-message";
import { Subscription } from "@/models/subscription";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import { setupTestDatabase } from "@/test/mongo";
import type { EmailMessage, Mailer } from "./email/mailer";
import { clientIp, countNewMessages, listOwnerMessages, receiveSiteMessage, setMessageRead } from "./site-messages";

setupTestDatabase();

let sent: EmailMessage[];
const mailer: Mailer = { send: async (m) => void sent.push(m) };
const human = { elapsedMs: 15_000 };

async function site(published = true) {
  const owner = await User.create({ email: "owner@example.test", name: "ნინო", locale: "ka" });
  const website = await Website.create({
    userId: owner._id,
    businessName: "სალონი ნინო",
    businessType: "beauty_salon",
    deployment: { status: published ? "published" : "unpublished" },
  });
  if (published) {
    await Subscription.create({ websiteId: website._id, userId: owner._id, provider: "test", status: "active", priceMinor: 5000 });
    await PublishedSite.create({
      websiteId: website._id,
      businessName: "სალონი ნინო",
      businessType: "beauty_salon",
      language: "ka",
      content: {},
      versionNumber: 1,
      fingerprint: "x",
      publishedAt: new Date(),
    });
  }
  return String(website._id);
}

beforeEach(() => {
  sent = [];
});

describe("receiveSiteMessage", () => {
  it("stores a contact message and emails the owner in their language", async () => {
    const id = await site();
    const result = await receiveSiteMessage(
      id,
      { kind: "contact", name: "გიორგი", phone: "+995 599 11 22 33", message: "გამარჯობა!", ...human },
      "203.0.113.7",
      mailer,
    );
    expect(result).toBe("stored");
    expect(await SiteMessage.countDocuments({ websiteId: id })).toBe(1);
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("owner@example.test");
    expect(sent[0].subject).toContain("სალონი ნინო");
    expect(sent[0].text).toContain("გიორგი");
    expect(sent[0].text).toContain("გამარჯობა!");
  });

  it("accepts messages only for published websites", async () => {
    const id = await site(false);
    await expect(
      receiveSiteMessage(id, { kind: "contact", name: "x", email: "a@b.ge", message: "hi", ...human }, "1.1.1.1", mailer),
    ).rejects.toMatchObject({ code: "not_found" });
    await expect(receiveSiteMessage("nope", {}, "1.1.1.1", mailer)).rejects.toMatchObject({ code: "not_found" });
  });

  it("silently drops honeypot and too-fast submissions", async () => {
    const id = await site();
    const base = { kind: "contact", name: "bot", email: "bot@x.ge", message: "buy" };
    expect(await receiveSiteMessage(id, { ...base, company: "ACME", ...human }, "1.1.1.1", mailer)).toBe("dropped");
    expect(await receiveSiteMessage(id, { ...base, elapsedMs: 300 }, "1.1.1.1", mailer)).toBe("dropped");
    expect(await SiteMessage.countDocuments()).toBe(0);
    expect(sent).toHaveLength(0);
  });

  it("requires a way to reply, and a date for bookings", async () => {
    const id = await site();
    await expect(
      receiveSiteMessage(id, { kind: "contact", name: "x", message: "hi", ...human }, "1.1.1.1", mailer),
    ).rejects.toMatchObject({ code: "validation_failed", details: { phone: ["required"] } });
    await expect(
      receiveSiteMessage(id, { kind: "table", name: "x", phone: "+995 599 112233", date: "2027-01-10", ...human }, "1.1.1.1", mailer),
    ).rejects.toMatchObject({ details: { guests: ["required"] } });
    expect(
      await receiveSiteMessage(id, { kind: "appointment", name: "x", phone: "599112233", date: "2027-01-10", service: "მანიკური", ...human }, "1.1.1.1", mailer),
    ).toBe("stored");
  });

  it("limits messages per sender, without storing their IP address", async () => {
    const id = await site();
    const msg = { kind: "contact", name: "x", email: "a@b.ge", message: "hi", ...human };
    for (let i = 0; i < 5; i++) await receiveSiteMessage(id, msg, "198.51.100.4", mailer);
    await expect(receiveSiteMessage(id, msg, "198.51.100.4", mailer)).rejects.toMatchObject({ code: "rate_limited" });
    // Another visitor is not affected.
    expect(await receiveSiteMessage(id, msg, "198.51.100.5", mailer)).toBe("stored");

    const stored = await SiteMessage.findOne().lean();
    expect(JSON.stringify(stored)).not.toContain("198.51.100.4");
  });

  it("keeps the message when the owner email fails", async () => {
    const id = await site();
    const failing: Mailer = { send: async () => Promise.reject(new Error("resend down")) };
    const result = await receiveSiteMessage(id, { kind: "contact", name: "x", email: "a@b.ge", message: "hi", ...human }, "1.1.1.1", failing);
    expect(result).toBe("stored");
    expect(await SiteMessage.countDocuments({ websiteId: new Types.ObjectId(id) })).toBe(1);
  });
});

describe("clientIp", () => {
  it("takes the first forwarded address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIp(new Headers({ "x-real-ip": "203.0.113.8" }))).toBe("203.0.113.8");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("the owner's inbox", () => {
  const message = { kind: "table", name: "გიორგი", phone: "599112233", date: "2027-01-10", time: "19:00", guests: 4, ...human };

  it("lists messages newest first and counts the new ones, also when the email failed", async () => {
    const id = await site();
    const owner = String((await Website.findById(id).lean())!.userId);
    await receiveSiteMessage(id, message, "1.1.1.1", { send: async () => Promise.reject(new Error("resend down")) });
    await receiveSiteMessage(id, { ...message, name: "ანა" }, "1.1.1.1", mailer);

    const { rows, total } = await listOwnerMessages(owner, 1);
    expect(total).toBe(2);
    expect(rows.map((m) => m.name)).toEqual(["ანა", "გიორგი"]);
    expect(rows[1]).toMatchObject({ siteName: "სალონი ნინო", kind: "table", phone: "599112233", date: "2027-01-10", time: "19:00", guests: 4, email: null, read: false });
    expect(JSON.stringify(rows)).not.toContain("ipHash");

    expect(await countNewMessages(owner)).toBe(2);
    await setMessageRead(owner, id, rows[0].id, true);
    expect(await countNewMessages(owner)).toBe(1);
    await setMessageRead(owner, id, rows[0].id, false);
    expect(await countNewMessages(owner)).toBe(2);
  });

  it("never shows or changes another owner's messages", async () => {
    const id = await site();
    await receiveSiteMessage(id, message, "1.1.1.1", mailer);
    const stored = String((await SiteMessage.findOne().lean())!._id);
    const stranger = String(new Types.ObjectId());
    const own = await Website.create({ userId: stranger, businessName: "სხვა", businessType: "cafe" });

    expect(await listOwnerMessages(stranger, 1)).toMatchObject({ rows: [], total: 0 });
    expect(await countNewMessages(stranger)).toBe(0);
    await expect(setMessageRead(stranger, id, stored, true)).rejects.toMatchObject({ code: "not_found" });
    // Naming a website of one's own does not open someone else's message.
    await expect(setMessageRead(stranger, String(own._id), stored, true)).rejects.toMatchObject({ code: "not_found" });
    expect((await SiteMessage.findOne().lean())!.readAt).toBeNull();
  });
});
