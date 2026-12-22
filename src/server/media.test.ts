import { Types } from "mongoose";
import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Media } from "@/models/media";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/models/platform-settings";
import { Website } from "@/models/website";
import { setupTestDatabase } from "@/test/mongo";
import type { ObjectStorage } from "./storage";

// In-memory storage: tests never write to disk or R2.
const files = new Map<string, number>();
const fakeStorage: ObjectStorage = {
  put: async (key, body) => void files.set(key, body.byteLength),
  delete: async (keys) => keys.forEach((k) => files.delete(k)),
  publicUrl: (key) => `https://media.test/${key}`,
};
vi.mock("./storage", () => ({ getStorage: () => fakeStorage }));

const { deleteMedia, listMedia, reorderMedia, updateMedia, uploadMedia } = await import("./media");
const { createWebsite, updateOwnedWebsite } = await import("./websites");

setupTestDatabase();

const alice = new Types.ObjectId().toString();
const bob = new Types.ObjectId().toString();
let jpeg: Uint8Array;

beforeEach(async () => {
  files.clear();
  jpeg ??= await sharp({ create: { width: 1500, height: 1000, channels: 3, background: "#c08060" } }).jpeg().toBuffer();
});

async function aliceSite() {
  return String((await createWebsite(alice, { businessName: "სალონი", businessType: "beauty_salon", language: "ka" }))._id);
}

describe("uploadMedia", () => {
  it("stores every size and returns their public URLs", async () => {
    const id = await aliceSite();
    const item = await uploadMedia(alice, id, { bytes: jpeg, role: "gallery" });
    expect(item.sources.map((s) => s.width)).toEqual([640, 1280, 1500]);
    expect(item.url).toBe(`https://media.test/sites/${id}/${item.id}/1500.webp`);
    expect([...files.keys()]).toHaveLength(3);
  });

  it("refuses uploads to another user's website", async () => {
    const id = await aliceSite();
    await expect(uploadMedia(bob, id, { bytes: jpeg, role: "gallery" })).rejects.toMatchObject({ code: "not_found" });
    expect(files.size).toBe(0);
  });

  it("replaces the previous logo, files included", async () => {
    const id = await aliceSite();
    const first = await uploadMedia(alice, id, { bytes: jpeg, role: "logo" });
    const second = await uploadMedia(alice, id, { bytes: jpeg, role: "logo" });
    expect((await listMedia(alice, id)).map((m) => m.id)).toEqual([second.id]);
    expect([...files.keys()].some((k) => k.includes(first.id))).toBe(false);
  });

  it("uses a replacement logo wherever the site shows the old one", async () => {
    const id = await aliceSite();
    const first = await uploadMedia(alice, id, { bytes: jpeg, role: "logo" });
    const logo = (mediaId: string) => ({
      sections: [{ id: "n", type: "navigation", variant: "standard", props: { logo: { mediaId }, links: [] } }],
    });
    await Website.updateOne({ _id: id }, { content: logo(first.id) });
    const second = await uploadMedia(alice, id, { bytes: jpeg, role: "logo" });
    const site = await Website.findById(id).lean();
    expect(site!.content).toEqual(logo(second.id));
    expect(site!.contentRevision).toBe(1);
  });

  it("enforces the per-website photo limit from platform settings", async () => {
    await PlatformSettings.create({ ...DEFAULT_PLATFORM_SETTINGS, key: "global", maxMediaPerWebsite: 2 });
    const id = await aliceSite();
    await uploadMedia(alice, id, { bytes: jpeg, role: "gallery" });
    await uploadMedia(alice, id, { bytes: jpeg, role: "gallery" });
    await expect(uploadMedia(alice, id, { bytes: jpeg, role: "gallery" })).rejects.toMatchObject({
      code: "conflict",
      details: { reason: "media_limit" },
    });
  });

  it("rejects files over the upload size limit", async () => {
    await PlatformSettings.create({ ...DEFAULT_PLATFORM_SETTINGS, key: "global", maxUploadBytes: 1024 });
    const id = await aliceSite();
    await expect(uploadMedia(alice, id, { bytes: jpeg, role: "gallery" })).rejects.toMatchObject({ code: "payload_too_large" });
  });

  it("leaves nothing behind when storage fails midway", async () => {
    const id = await aliceSite();
    let calls = 0;
    const flaky: ObjectStorage = {
      ...fakeStorage,
      put: async (key, body) => {
        if (++calls === 2) throw new Error("network");
        files.set(key, body.byteLength);
      },
    };
    await expect(uploadMedia(alice, id, { bytes: jpeg, role: "gallery" }, flaky)).rejects.toThrow("network");
    expect(files.size).toBe(0);
    expect(await Media.countDocuments()).toBe(0);
  });
});

describe("managing media", () => {
  it("reorders a role's images and rejects incomplete id lists", async () => {
    const id = await aliceSite();
    const a = await uploadMedia(alice, id, { bytes: jpeg, role: "gallery" });
    const b = await uploadMedia(alice, id, { bytes: jpeg, role: "gallery" });
    const list = await reorderMedia(alice, id, "gallery", [b.id, a.id]);
    expect(list.filter((m) => m.role === "gallery").sort((x, y) => x.order - y.order).map((m) => m.id)).toEqual([b.id, a.id]);
    await expect(reorderMedia(alice, id, "gallery", [a.id])).rejects.toMatchObject({ code: "validation_failed" });
  });

  it("updates alt text without touching the role, and the reverse", async () => {
    const id = await aliceSite();
    const item = await uploadMedia(alice, id, { bytes: jpeg, role: "gallery" });
    await updateMedia(alice, id, item.id, { alt: "ინტერიერი" });
    const moved = await updateMedia(alice, id, item.id, { role: "interior" });
    expect(moved).toMatchObject({ role: "interior", alt: "ინტერიერი" });
  });

  it("unlinks dishes that used a deleted photo and rejects photos of other websites", async () => {
    const id = await aliceSite();
    const photo = await uploadMedia(alice, id, { bytes: jpeg, role: "product" });
    const dish = { id: "d1", category: "მთავარი", name: "ხინკალი" };
    await updateOwnedWebsite(alice, id, { details: { menu: [{ ...dish, photoMediaId: photo.id }] } });
    await expect(
      updateOwnedWebsite(alice, await aliceSite(), { details: { menu: [{ ...dish, photoMediaId: photo.id }] } }),
    ).rejects.toMatchObject({ code: "validation_failed", details: { "details.menu": ["invalid_media"] } });

    await deleteMedia(alice, id, photo.id);
    const site = await Website.findById(id).lean();
    expect((site!.details as { menu: object[] }).menu[0]).toEqual(dish);
  });

  it("deletes files and unlinks team members who used the photo", async () => {
    const id = await aliceSite();
    const photo = await uploadMedia(alice, id, { bytes: jpeg, role: "team" });
    await updateOwnedWebsite(alice, id, { details: { team: [{ id: "m1", name: "ნინო", photoMediaId: photo.id }] } });

    await deleteMedia(alice, id, photo.id);
    expect(files.size).toBe(0);
    const site = await Website.findById(id).lean();
    expect((site!.details as { team: object[] }).team[0]).toEqual({ id: "m1", name: "ნინო" });
  });

  it("refuses to delete a photo the published content still uses", async () => {
    const id = await aliceSite();
    const photo = await uploadMedia(alice, id, { bytes: jpeg, role: "cover" });
    await Website.updateOne({ _id: id }, { content: { sections: [{ id: "hero", props: { image: { mediaId: photo.id } } }] } });
    await expect(deleteMedia(alice, id, photo.id)).rejects.toMatchObject({ details: { reason: "media_in_use" } });
  });

  it("only links team members to this website's own photos", async () => {
    const mine = await aliceSite();
    const other = await aliceSite();
    const foreign = await uploadMedia(alice, other, { bytes: jpeg, role: "team" });
    await expect(
      updateOwnedWebsite(alice, mine, { details: { team: [{ id: "m1", name: "x", photoMediaId: foreign.id }] } }),
    ).rejects.toMatchObject({ code: "validation_failed", details: { "details.team": ["invalid_media"] } });
  });
});
