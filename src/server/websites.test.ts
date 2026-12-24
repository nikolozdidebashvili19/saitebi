import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { Media } from "@/models/media";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/models/platform-settings";
import { Template } from "@/models/template";
import { seedTemplates } from "./template-seed";
import { toWebsiteDetail } from "./website-dto";
import { SiteMessage } from "@/models/site-message";
import { Subscription } from "@/models/subscription";
import { WebsiteVersion } from "@/models/website-version";
import { setupTestDatabase } from "@/test/mongo";
import type { UpdateWebsiteInput } from "@/lib/validation/website";
import {
  createWebsite,
  deleteOwnedWebsite,
  getOwnedWebsite,
  listWebsites,
  updateOwnedWebsite,
} from "./websites";

setupTestDatabase();

const alice = new Types.ObjectId().toString();
const bob = new Types.ObjectId().toString();

async function aliceSite() {
  const site = await createWebsite(alice, { businessName: "ლამაზი სალონი", businessType: "beauty_salon", language: "ka" });
  return site._id.toString();
}

describe("website ownership", () => {
  it("lets the owner read, update and list their site", async () => {
    const id = await aliceSite();
    expect((await getOwnedWebsite(alice, id)).businessName).toBe("ლამაზი სალონი");

    const updated = await updateOwnedWebsite(alice, id, { businessInfo: { phone: "+995 555 12 34 56", socialLinks: [], workingHours: [] } });
    expect(updated.businessInfo?.phone).toBe("+995 555 12 34 56");

    expect(await listWebsites(alice)).toHaveLength(1);
  });

  it("hides another user's site on read, update, delete and list", async () => {
    const id = await aliceSite();
    await expect(getOwnedWebsite(bob, id)).rejects.toMatchObject({ code: "not_found" });
    await expect(updateOwnedWebsite(bob, id, { businessName: "hacked" })).rejects.toMatchObject({ code: "not_found" });
    await expect(deleteOwnedWebsite(bob, id)).rejects.toMatchObject({ code: "not_found" });
    expect(await listWebsites(bob)).toHaveLength(0);
    expect((await getOwnedWebsite(alice, id)).businessName).toBe("ლამაზი სალონი");
  });

  it("treats malformed ids as not found", async () => {
    await expect(getOwnedWebsite(alice, "not-an-id")).rejects.toMatchObject({ code: "not_found" });
    await expect(getOwnedWebsite(alice, "aaaaaaaaaaaa")).rejects.toMatchObject({ code: "not_found" });
  });

  it("ignores system fields smuggled into an update", async () => {
    const id = await aliceSite();
    const smuggled = { businessName: "ok", userId: bob, deployment: { status: "published" }, content: { evil: true } };
    await updateOwnedWebsite(alice, id, smuggled as UpdateWebsiteInput);
    const site = await getOwnedWebsite(alice, id);
    expect(site.userId.toString()).toBe(alice);
    expect(site.deployment?.status).toBe("unpublished");
    expect(site.content).toBeNull();
  });

  it("rejects invalid input", async () => {
    const id = await aliceSite();
    await expect(updateOwnedWebsite(alice, id, { businessName: "" })).rejects.toThrow();
    await expect(
      updateOwnedWebsite(alice, id, { designPreferences: { colors: ["red"], theme: "light" } }),
    ).rejects.toThrow();
  });
});

describe("website deletion", () => {
  it("removes versions, media and customers' messages and returns storage keys", async () => {
    const id = await aliceSite();
    const websiteId = new Types.ObjectId(id);
    const userId = new Types.ObjectId(alice);
    await WebsiteVersion.create({ websiteId, userId, versionNumber: 1, content: {}, source: "generation" });
    await SiteMessage.create({ websiteId, kind: "contact", name: "გიორგი", phone: "599112233", message: "hi", ipHash: "x" });
    await Media.create({ websiteId, userId, storageKey: "sites/a/logo", widths: [640, 1280], url: "https://cdn/x", mimeType: "image/webp", sizeBytes: 10 });

    const result = await deleteOwnedWebsite(alice, id);
    expect(result.storageKeys).toEqual(["sites/a/logo/640.webp", "sites/a/logo/1280.webp"]);
    expect(await WebsiteVersion.countDocuments({ websiteId })).toBe(0);
    expect(await Media.countDocuments({ websiteId })).toBe(0);
    expect(await SiteMessage.countDocuments({ websiteId })).toBe(0);
  });

  it("refuses while a subscription is live", async () => {
    const id = await aliceSite();
    await Subscription.create({ userId: alice, websiteId: id, provider: "test", status: "trialing", priceMinor: 5000 });
    await expect(deleteOwnedWebsite(alice, id)).rejects.toMatchObject({ code: "conflict" });
  });
});

describe("subscriptions", () => {
  it("allows only one live subscription per website", async () => {
    const id = await aliceSite();
    await Subscription.create({ userId: alice, websiteId: id, provider: "test", status: "active", priceMinor: 5000 });
    await expect(
      Subscription.create({ userId: alice, websiteId: id, provider: "test", status: "trialing", priceMinor: 5000 }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("allows a new subscription after the previous one ended", async () => {
    const id = await aliceSite();
    await Subscription.create({ userId: alice, websiteId: id, provider: "test", status: "canceled", priceMinor: 5000 });
    const next = await Subscription.create({ userId: alice, websiteId: id, provider: "test", status: "active", priceMinor: 5000 });
    expect(next.live).toBe(true);
  });
});

describe("wizard updates", () => {
  it("starts new websites after the business step", async () => {
    const id = await aliceSite();
    expect((await getOwnedWebsite(alice, id)).wizardStep).toBe(1);
  });

  it("never moves wizard progress backwards", async () => {
    const id = await aliceSite();
    await updateOwnedWebsite(alice, id, { wizardStep: 5 });
    await updateOwnedWebsite(alice, id, { wizardStep: 2 });
    expect((await getOwnedWebsite(alice, id)).wizardStep).toBe(5);
  });

  it("keeps only features the category offers and the admin allows", async () => {
    const id = await aliceSite();
    await PlatformSettings.create({ ...DEFAULT_PLATFORM_SETTINGS, key: "global", disabledFeatures: ["faq"] });
    await expect(
      updateOwnedWebsite(alice, id, { selectedFeatures: ["team"], details: { team: [{ id: "m1", name: "ნინო", bio: " " }] } }),
    ).rejects.toMatchObject({ code: "validation_failed", details: { "details.team.0.bio": ["required"] } });
    const site = await updateOwnedWebsite(alice, id, { selectedFeatures: ["services", "menu", "faq", "team"] });
    expect(site.selectedFeatures).toEqual(["services", "team"]);
  });

  it("drops features and the template that do not fit a new business type", async () => {
    await seedTemplates();
    const id = await aliceSite();
    const salonTemplate = await Template.findOne({ key: "beauty_salon.elegant" }).lean();
    await updateOwnedWebsite(alice, id, {
      templateId: String(salonTemplate!._id),
      selectedFeatures: ["services", "about", "appointment_requests"],
    });

    const site = await updateOwnedWebsite(alice, id, { businessType: "restaurant" });
    expect(site.templateId).toBeNull();
    expect(site.selectedFeatures).toEqual(["about"]);
  });

  it("only accepts an active template of the website's category", async () => {
    await seedTemplates();
    const id = await aliceSite();
    const gym = await Template.findOne({ key: "gym.bold" }).lean();
    await expect(updateOwnedWebsite(alice, id, { templateId: String(gym!._id) })).rejects.toMatchObject({
      code: "validation_failed",
      details: { templateId: ["invalid_template"] },
    });

    const salon = await Template.findOne({ key: "beauty_salon.luxury" }).lean();
    await Template.updateOne({ _id: salon!._id }, { isActive: false });
    await expect(updateOwnedWebsite(alice, id, { templateId: String(salon!._id) })).rejects.toMatchObject({
      code: "validation_failed",
    });
  });

  it("stores owner details and reports field errors by path", async () => {
    const id = await aliceSite();
    const details = {
      services: [{ id: "s1", name: "მანიკური", price: 40, priceFrom: true, durationMinutes: 60 }],
      booking: { instructions: "გთხოვთ, ჩაეწეროთ ერთი დღით ადრე." },
    };
    const site = await updateOwnedWebsite(alice, id, { details } as UpdateWebsiteInput);
    expect(site.details).toMatchObject(details);

    await expect(
      updateOwnedWebsite(alice, id, { details: { services: [{ id: "s1", name: "", price: 1.234 }] } } as UpdateWebsiteInput),
    ).rejects.toMatchObject({
      code: "validation_failed",
      details: { "details.services.0.name": expect.any(Array), "details.services.0.price": ["max_two_decimals"] },
    });
  });

  it("does not continue without a description, an address and a phone, but saves them unfinished", async () => {
    const id = await aliceSite();
    const businessInfo = { shortDescription: "კაფე ვაკეში", address: "   ", phone: "" };
    await expect(updateOwnedWebsite(alice, id, { businessInfo, wizardStep: 2 } as UpdateWebsiteInput)).rejects.toMatchObject({
      code: "validation_failed",
      details: { "businessInfo.address": ["required"], "businessInfo.phone": ["required"] },
    });
    // "Save and exit" and "Back" send no finished step.
    expect((await updateOwnedWebsite(alice, id, { businessInfo } as UpdateWebsiteInput)).businessInfo?.shortDescription).toBe("კაფე ვაკეში");
    const done = await updateOwnedWebsite(alice, id, { businessInfo: { ...businessInfo, address: "თბილისი", phone: "599 11 22 33" }, wizardStep: 2 } as UpdateWebsiteInput);
    expect(done.wizardStep).toBe(2);
  });

  it("round-trips details with blank optional fields (regression: blanks were stored as null and the read dropped everything)", async () => {
    const id = await aliceSite();
    await updateOwnedWebsite(alice, id, {
      details: {
        services: [{ id: "s1", name: "მანიკური", description: "", price: "", durationMinutes: "" }],
        offers: [{ id: "o1", title: "-20%", validUntil: "" }],
      },
    } as UpdateWebsiteInput);
    const detail = await toWebsiteDetail(await getOwnedWebsite(alice, id));
    expect(detail.details.services).toEqual([{ id: "s1", name: "მანიკური", priceFrom: false }]);
    expect(detail.details.offers).toEqual([{ id: "o1", title: "-20%" }]);
  });

  it("clears optional business info that the owner blanked", async () => {
    const id = await aliceSite();
    await updateOwnedWebsite(alice, id, { businessInfo: { phone: "+995 555 11 22 33", email: "a@b.ge" } } as UpdateWebsiteInput);
    const site = await updateOwnedWebsite(alice, id, { businessInfo: { phone: "", email: "" } } as UpdateWebsiteInput);
    expect(site.businessInfo?.phone).toBeUndefined();
    expect(site.businessInfo?.email).toBeUndefined();
  });
});
