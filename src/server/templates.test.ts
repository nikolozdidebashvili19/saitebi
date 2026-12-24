import { describe, expect, it } from "vitest";
import { Template } from "@/models/template";
import { setupTestDatabase } from "@/test/mongo";
import { seedTemplates } from "./template-seed";
import { getTemplateBlueprint, listTemplates } from "./templates";

setupTestDatabase();

describe("template seeding and listing", () => {
  it("seeds idempotently", async () => {
    const first = await seedTemplates();
    expect(first.created).toBeGreaterThan(20);
    const snapshot = await Template.find({}, { updatedAt: 0 }).sort({ key: 1 }).lean();

    const second = await seedTemplates();
    expect(second.created).toBe(0);
    // Only timestamps change on a re-seed; no duplicates, identical content.
    expect(await Template.find({}, { updatedAt: 0 }).sort({ key: 1 }).lean()).toEqual(snapshot);
  });

  it("lists a category's templates with localized names, in order", async () => {
    await seedTemplates();
    const salon = await listTemplates("beauty_salon");
    expect(salon.map((t) => t.key)).toEqual([
      "beauty_salon.elegant",
      "beauty_salon.modern",
      "beauty_salon.pop",
      "beauty_salon.luxury",
      "beauty_salon.evening",
      "beauty_salon.warm",
      "beauty_salon.retro",
      "beauty_salon.swatches",
      "beauty_salon.mosaic",
      "beauty_salon.mirror",
    ]);
    expect(salon[0].name).toEqual({ ka: "კლასიკური", en: "Classic" });
  });

  it("keeps an admin's deactivation across re-seeding", async () => {
    await seedTemplates();
    await Template.updateOne({ key: "gym.bold" }, { isActive: false });
    await seedTemplates();
    expect((await listTemplates("gym")).map((t) => t.key)).not.toContain("gym.bold");
  });

  it("stops offering designs that no longer exist", async () => {
    await seedTemplates();
    const old = await Template.findOne({ key: "gym.bold" }).lean();
    await Template.create({ ...old, _id: undefined, key: "gym.gone" });
    expect((await seedTemplates()).retired).toBe(1);
    expect((await listTemplates("gym")).map((t) => t.key)).not.toContain("gym.gone");
  });

  it("skips templates whose stored blueprint is invalid", async () => {
    await seedTemplates();
    await Template.updateOne({ key: "cafe.warm" }, { structure: { broken: true } });
    const keys = (await listTemplates("cafe")).map((t) => t.key);
    expect(keys).not.toContain("cafe.warm");
    expect(keys.length).toBeGreaterThan(0);
  });

  it("returns a blueprint only for an active template of the right category", async () => {
    await seedTemplates();
    const [gym] = await listTemplates("gym");
    await expect(getTemplateBlueprint(gym.id, "gym")).resolves.toMatchObject({ variants: { hero: gym.variants.hero } });
    await expect(getTemplateBlueprint(gym.id, "restaurant")).rejects.toMatchObject({ code: "not_found" });
    await expect(getTemplateBlueprint("nope", "gym")).rejects.toMatchObject({ code: "not_found" });
  });
});
