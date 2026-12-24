import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SubscriptionStatus } from "@/lib/domain";
import { assembleSite, planContent } from "@/lib/site/assemble";
import type { WebsiteContent } from "@/lib/site/content-schema";
import { Media } from "@/models/media";
import { PublishedSite } from "@/models/published-site";
import { Subscription } from "@/models/subscription";
import { Website } from "@/models/website";
import { setupTestDatabase } from "@/test/mongo";
import { salonBlueprint, salonCopy, salonSource } from "@/test/site-fixtures";
import type { SessionUser } from "./access";
import { deleteMedia } from "./media";
import { findPublishedSite, publishedLanguages } from "./published-site";
import { getPublishingInfo, publishWebsite, unpublishWebsite } from "./publishing";
import { grantsAccess } from "./subscription-access";
import { deleteOwnedWebsite, getOwnedWebsite } from "./websites";

const deleted: string[] = [];
vi.mock("./storage", () => ({
  getStorage: () => ({
    put: async () => {},
    delete: async (keys: string[]) => void deleted.push(...keys),
    publicUrl: (key: string) => `https://media.test/${key}`,
  }),
}));

setupTestDatabase();
beforeEach(() => {
  deleted.length = 0;
});

const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);
const session = (id = new Types.ObjectId()): SessionUser => ({
  id: String(id),
  email: "a@example.test",
  name: "a",
  emailVerified: true,
  role: "user",
  status: "active",
  locale: "ka",
});

async function subscribe(websiteId: string, userId: string, status: SubscriptionStatus, dates: Record<string, Date> = {}) {
  await Subscription.deleteMany({ websiteId });
  await Subscription.create({ websiteId, userId, provider: "test", status, priceMinor: 5000, ...dates });
}

async function readySite(user: SessionUser, { subscribed = true } = {}) {
  const site = await Website.create({ userId: user.id, businessName: "სალონი ნინო", businessType: "beauty_salon", status: "ready" });
  const id = String(site._id);
  const media = await Media.create({
    websiteId: id, userId: user.id, storageKey: `sites/${id}/a`, widths: [640], url: "u", role: "interior", mimeType: "image/webp", sizeBytes: 1,
  });
  const photos = [{ id: String(media._id), role: "interior" as const, order: 0 }];
  const content = assembleSite(planContent(salonBlueprint(), salonSource(), photos), salonSource(), photos, salonCopy());
  await Website.updateOne({ _id: id }, { content });
  if (subscribed) await subscribe(id, user.id, "trialing", { trialEnd: inDays(20) });
  return { id, mediaId: String(media._id), content };
}

const heading = (c: unknown) => {
  const hero = (c as WebsiteContent).sections.find((s) => s.type === "hero");
  return hero?.type === "hero" ? hero.props.heading.ka : undefined;
};
const withHeading = (c: WebsiteContent, ka: string): WebsiteContent => ({
  ...c,
  sections: c.sections.map((s) => (s.type === "hero" ? { ...s, props: { ...s.props, heading: { ka } } } : s)),
});
const deployment = async (id: string) => (await Website.findById(id).lean())!.deployment!;

describe("grantsAccess", () => {
  const sub = (status: SubscriptionStatus, dates: Partial<Parameters<typeof grantsAccess>[0]> = {}) =>
    grantsAccess({ status, trialEnd: null, currentPeriodEnd: null, graceUntil: null, cancelAtPeriodEnd: false, ...dates });

  it("checks dates, not only the status", () => {
    expect(sub("trialing", { trialEnd: inDays(1) })).toBe(true);
    expect(sub("trialing", { trialEnd: inDays(-1) })).toBe(true); // first payment still arriving
    expect(sub("trialing", { trialEnd: inDays(-3) })).toBe(false);
    expect(sub("trialing", { trialEnd: inDays(-1), cancelAtPeriodEnd: true })).toBe(false);
    expect(sub("trialing")).toBe(false);
    expect(sub("active", { currentPeriodEnd: inDays(5) })).toBe(true);
    expect(sub("active", { currentPeriodEnd: inDays(-1) })).toBe(true); // renewal still arriving
    expect(sub("active", { currentPeriodEnd: inDays(-3) })).toBe(false);
    expect(sub("active", { currentPeriodEnd: inDays(-1), cancelAtPeriodEnd: true })).toBe(false);
    expect(sub("past_due", { graceUntil: inDays(1) })).toBe(true);
    expect(sub("past_due")).toBe(false);
    for (const status of ["incomplete", "canceled", "expired"] as const) {
      expect(sub(status, { trialEnd: inDays(9), currentPeriodEnd: inDays(9), graceUntil: inDays(9) })).toBe(false);
    }
  });
});

describe("publishWebsite", () => {
  it("puts a copy online that later edits do not change until published again", async () => {
    const user = session();
    const { id, content } = await readySite(user);
    await publishWebsite(user, id, { subdomain: "Salon-Nino" });

    expect(await deployment(id)).toMatchObject({ status: "published", lastError: null });
    await Website.updateOne({ _id: id }, { content: withHeading(content, "ახალი"), businessName: "სხვა" });
    const before = await findPublishedSite("salon-nino");
    expect(before!.businessName).toBe("სალონი ნინო");
    expect(heading(before!.content)).not.toBe("ახალი");
    expect((await getPublishingInfo(await getOwnedWebsite(user.id, id))).hasUnpublishedChanges).toBe(true);

    await publishWebsite(user, id, { subdomain: "salon-nino" });
    expect(heading((await findPublishedSite("salon-nino"))!.content)).toBe("ახალი");
    expect((await getPublishingInfo(await getOwnedWebsite(user.id, id))).hasUnpublishedChanges).toBe(false);
    expect(await PublishedSite.countDocuments()).toBe(1);
  });

  it("refuses other people's sites, unverified owners, unpaid, empty and suspended sites", async () => {
    const user = session();
    const { id } = await readySite(user, { subscribed: false });
    const attempt = (as = user) => publishWebsite(as, id, { subdomain: "salon-nino" });

    await expect(attempt(session())).rejects.toMatchObject({ code: "not_found" });
    await expect(attempt({ ...user, emailVerified: false })).rejects.toMatchObject({ details: { reason: "email_not_verified" } });
    await expect(attempt()).rejects.toMatchObject({ details: { reason: "subscription_required" } });
    await subscribe(id, user.id, "trialing", { trialEnd: inDays(-3) });
    await expect(attempt()).rejects.toMatchObject({ details: { reason: "subscription_required" } });

    await subscribe(id, user.id, "active", { currentPeriodEnd: inDays(10) });
    await Website.updateOne({ _id: id }, { "deployment.status": "suspended" });
    await expect(attempt()).rejects.toMatchObject({ details: { reason: "site_suspended" } });
    await expect(unpublishWebsite(user.id, id)).rejects.toMatchObject({ details: { reason: "site_suspended" } });
    await Website.updateOne({ _id: id }, { "deployment.status": "unpublished", content: null });
    await expect(attempt()).rejects.toMatchObject({ details: { reason: "no_content" } });
    expect(await PublishedSite.countDocuments()).toBe(0);
  });

  it("refuses sections with nothing in them, and keeps what is online", async () => {
    const user = session();
    const { id, content } = await readySite(user);
    const attempt = () => publishWebsite(user, id, { subdomain: "salon" });
    const withServices = (items: unknown[]) => ({ ...content, sections: content.sections.map((s) => (s.type === "services" ? { ...s, props: { ...s.props, items } } : s)) });
    await Website.updateOne({ _id: id }, { content: withServices([]) });
    await expect(attempt()).rejects.toMatchObject({ details: { reason: "empty_sections", sections: ["services"] } });
    expect((await deployment(id)).status).toBe("unpublished");

    await Website.updateOne({ _id: id }, { content });
    await attempt();
    await Website.updateOne({ _id: id }, { content: withServices([]) });
    await expect(attempt()).rejects.toMatchObject({ details: { reason: "empty_sections" } });
    expect((await findPublishedSite("salon"))!.content).toEqual(content);
  });

  it("gives an address to one website only, and frees it when the site moves", async () => {
    const [a, b] = [session(), session()];
    const [siteA, siteB] = [await readySite(a), await readySite(b)];
    await publishWebsite(a, siteA.id, { subdomain: "salon" });
    await expect(publishWebsite(b, siteB.id, { subdomain: "salon" })).rejects.toMatchObject({
      code: "validation_failed",
      details: { subdomain: ["taken"] },
    });
    expect((await deployment(siteB.id)).status).toBe("unpublished");

    await publishWebsite(a, siteA.id, { subdomain: "salon-vake" });
    expect(await findPublishedSite("salon")).toBeNull();
    await publishWebsite(b, siteB.id, { subdomain: "salon" });
    expect(String((await findPublishedSite("salon"))!.websiteId)).toBe(siteB.id);
    expect(String((await findPublishedSite("salon-vake"))!.websiteId)).toBe(siteA.id);
  });

  it("keeps the old version and address online when an update fails", async () => {
    const user = session();
    const { id, content } = await readySite(user);
    await publishWebsite(user, id, { subdomain: "salon" });
    await Website.updateOne({ _id: id }, { content: { ...content, sections: "broken" } });
    await expect(publishWebsite(user, id, { subdomain: "salon-new" })).rejects.toMatchObject({ details: { reason: "invalid_content" } });

    expect(await deployment(id)).toMatchObject({ status: "published", lastError: "invalid_content" });
    expect(heading((await findPublishedSite("salon"))!.content)).toBe(heading(content));
    expect(await findPublishedSite("salon-new")).toBeNull();
  });

  it("records a failed first publish and gives the address back", async () => {
    const user = session();
    const { id } = await readySite(user);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const replace = vi.spyOn(PublishedSite, "replaceOne").mockRejectedValueOnce(new Error("db down"));
    await expect(publishWebsite(user, id, { subdomain: "salon" })).rejects.toThrow("db down");
    replace.mockRestore();
    error.mockRestore();
    expect(await deployment(id)).toMatchObject({ status: "failed", lastError: "internal_error" });
    expect((await Website.findById(id).lean())!.subdomain).toBeUndefined();
    await publishWebsite(user, id, { subdomain: "salon" });
    expect((await deployment(id)).status).toBe("published");
  });

  it("runs one operation at a time, but recovers from one that died", async () => {
    const user = session();
    const { id } = await readySite(user);
    await Website.updateOne({ _id: id }, { "deployment.status": "publishing", "deployment.startedAt": new Date() });
    await expect(publishWebsite(user, id, { subdomain: "salon" })).rejects.toMatchObject({ details: { reason: "publish_busy" } });
    await Website.updateOne({ _id: id }, { "deployment.startedAt": new Date(Date.now() - 5 * 60_000) });
    await publishWebsite(user, id, { subdomain: "salon" });
    expect((await deployment(id)).status).toBe("published");
  });
});

describe("serving", () => {
  it("stops when the subscription runs out or the site is suspended, and resumes after", async () => {
    const user = session();
    const { id } = await readySite(user);
    await publishWebsite(user, id, { subdomain: "salon" });
    await Subscription.updateOne({ websiteId: id }, { trialEnd: inDays(-3) });
    expect(await findPublishedSite("salon")).toBeNull();
    await subscribe(id, user.id, "active", { currentPeriodEnd: inDays(30) });
    expect(await findPublishedSite("salon")).not.toBeNull();
    await Website.updateOne({ _id: id }, { "deployment.status": "suspended" });
    expect(await findPublishedSite("salon")).toBeNull();
  });

  it("unpublishes one site without touching another", async () => {
    const [a, b] = [session(), session()];
    const [siteA, siteB] = [await readySite(a), await readySite(b)];
    await publishWebsite(a, siteA.id, { subdomain: "salon-a" });
    await publishWebsite(b, siteB.id, { subdomain: "salon-b" });
    await expect(unpublishWebsite(b.id, siteA.id)).rejects.toMatchObject({ code: "not_found" });
    await unpublishWebsite(a.id, siteA.id);
    expect(await findPublishedSite("salon-a")).toBeNull();
    expect(await findPublishedSite("salon-b")).not.toBeNull();
    expect((await deployment(siteA.id)).status).toBe("unpublished");
    // The address stays with its owner.
    expect((await getPublishingInfo(await getOwnedWebsite(a.id, siteA.id))).subdomain).toBe("salon-a");
  });

  it("offers a second language only when the site has text in it", async () => {
    const user = session();
    const { id, content } = await readySite(user);
    await Website.updateOne({ _id: id }, { secondaryLanguage: "en" });
    await publishWebsite(user, id, { subdomain: "salon" });
    expect(publishedLanguages((await findPublishedSite("salon"))!)).toEqual(["ka"]);
    const seo = { ...content.seo, title: { ...content.seo.title, en: "Salon Nino" } };
    await Website.updateOne({ _id: id }, { content: { ...content, seo } });
    await publishWebsite(user, id, { subdomain: "salon" });
    expect(publishedLanguages((await findPublishedSite("salon"))!)).toEqual(["ka", "en"]);
  });

  it("suggests a free address", async () => {
    const [a, b] = [session(), session()];
    const [siteA, siteB] = [await readySite(a), await readySite(b)];
    await publishWebsite(a, siteA.id, { subdomain: "saloni-nino" });
    expect((await getPublishingInfo(await getOwnedWebsite(b.id, siteB.id))).subdomain).toBe("saloni-nino-2");
  });
});

describe("photos of a published site", () => {
  async function removePhotoFromDraft() {
    const user = session();
    const { id, mediaId, content } = await readySite(user);
    await publishWebsite(user, id, { subdomain: "salon" });
    const without = assembleSite(planContent(salonBlueprint(), salonSource(), []), salonSource(), [], salonCopy());
    await Website.updateOne({ _id: id }, { content: { ...without, theme: content.theme } });
    await deleteMedia(user.id, id, mediaId);
    return { user, id, file: `sites/${id}/a/640.webp` };
  }

  it("keeps the file while the public copy shows it, and deletes it with the next publish", async () => {
    const { user, id, file } = await removePhotoFromDraft();
    expect(deleted).toEqual([]);
    expect((await findPublishedSite("salon"))!.media).toHaveLength(1);
    await publishWebsite(user, id, { subdomain: "salon" });
    expect(deleted).toEqual([file]);
  });

  it("returns such files when the website is deleted", async () => {
    const { user, id, file } = await removePhotoFromDraft();
    await Subscription.deleteMany({ websiteId: id });
    expect((await deleteOwnedWebsite(user.id, id)).storageKeys).toEqual([file]);
    expect(await PublishedSite.countDocuments()).toBe(0);
  });
});
