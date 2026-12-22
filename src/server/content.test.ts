import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { assembleSite, planContent } from "@/lib/site/assemble";
import type { WebsiteContent } from "@/lib/site/content-schema";
import { Media } from "@/models/media";
import { Website } from "@/models/website";
import { WebsiteVersion } from "@/models/website-version";
import { setupTestDatabase } from "@/test/mongo";
import { salonBlueprint, salonCopy, salonSource } from "@/test/site-fixtures";
import { saveContent } from "./content";

setupTestDatabase();

const owner = new Types.ObjectId();
const other = new Types.ObjectId();

async function siteWithContent() {
  const site = await Website.create({ userId: owner, businessName: "x", businessType: "beauty_salon", status: "ready" });
  const media = await Media.create({ websiteId: site._id, userId: owner, storageKey: "k", widths: [640], url: "u", role: "interior", mimeType: "image/webp", sizeBytes: 1 });
  const plan = planContent(salonBlueprint(), salonSource(), [{ id: String(media._id), role: "interior", order: 0 }]);
  const content = assembleSite(plan, salonSource(), [{ id: String(media._id), role: "interior", order: 0 }], salonCopy());
  await Website.updateOne({ _id: site._id }, { content });
  return { id: String(site._id), content };
}

const withHeading = (c: WebsiteContent, heading: string): WebsiteContent => ({
  ...c,
  sections: c.sections.map((s) => (s.type === "hero" ? { ...s, props: { ...s.props, heading: { ka: heading } } } : s)),
});

describe("saveContent", () => {
  it("saves valid content and bumps the revision", async () => {
    const { id, content } = await siteWithContent();
    expect(await saveContent(String(owner), id, { content: withHeading(content, "ახალი"), baseRevision: 0 })).toEqual({ revision: 1 });
    const site = await Website.findById(id).lean();
    expect(JSON.stringify(site!.content)).toContain("ახალი");
  });

  it("refuses an edit based on an old revision (another tab or the AI changed the site)", async () => {
    const { id, content } = await siteWithContent();
    await saveContent(String(owner), id, { content: withHeading(content, "პირველი"), baseRevision: 0 });
    await expect(saveContent(String(owner), id, { content: withHeading(content, "მეორე"), baseRevision: 0 })).rejects.toMatchObject({
      details: { reason: "stale_revision" },
    });
  });

  it("rejects invalid content, unreadable colors and other websites' photos", async () => {
    const { id, content } = await siteWithContent();
    await expect(saveContent(String(owner), id, { content: withHeading(content, ""), baseRevision: 0 })).rejects.toMatchObject({ code: "validation_failed" });

    const unreadable = { ...content, theme: { ...content.theme, colors: { ...content.theme.colors, text: content.theme.colors.background } } };
    await expect(saveContent(String(owner), id, { content: unreadable, baseRevision: 0 })).rejects.toMatchObject({
      details: { "theme.colors": ["low_contrast"] },
    });

    const foreign = withHeading(content, "x");
    const hero = foreign.sections.find((s) => s.type === "hero")!;
    if (hero.type === "hero") hero.props.image = { mediaId: String(new Types.ObjectId()) };
    await expect(saveContent(String(owner), id, { content: foreign, baseRevision: 0 })).rejects.toMatchObject({
      details: { content: ["invalid_media"] },
    });
  });

  it("only lets the owner save", async () => {
    const { id, content } = await siteWithContent();
    await expect(saveContent(String(other), id, { content, baseRevision: 0 })).rejects.toMatchObject({ code: "not_found" });
  });

  it("refuses edits while the AI is generating", async () => {
    const { id, content } = await siteWithContent();
    await Website.updateOne({ _id: id }, { status: "generating" });
    await expect(saveContent(String(owner), id, { content, baseRevision: 0 })).rejects.toMatchObject({ details: { reason: "generating" } });
  });

  it("keeps one restore point per editing burst", async () => {
    const { id, content } = await siteWithContent();
    await WebsiteVersion.create({ websiteId: id, userId: owner, versionNumber: 1, content, source: "generation" });
    await saveContent(String(owner), id, { content: withHeading(content, "ა"), baseRevision: 0 });
    await saveContent(String(owner), id, { content: withHeading(content, "ბ"), baseRevision: 1 });
    const versions = await WebsiteVersion.find({ websiteId: id }).sort({ versionNumber: 1 }).lean();
    expect(versions.map((v) => [v.versionNumber, v.source])).toEqual([
      [1, "generation"],
      [2, "manual"],
    ]);
    expect(JSON.stringify(versions[1].content)).toContain('"ბ"');
    expect((await Website.findById(id).lean())!.currentVersion).toBe(2);
  });
});
