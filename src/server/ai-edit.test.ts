import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import type { EditProposal } from "@/lib/site/ai-edit";
import { assembleSite, planContent } from "@/lib/site/assemble";
import { AiUsage } from "@/models/ai-usage";
import { Media } from "@/models/media";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/models/platform-settings";
import { Website } from "@/models/website";
import { WebsiteVersion } from "@/models/website-version";
import type { SessionUser } from "@/server/access";
import { setupTestDatabase } from "@/test/mongo";
import { salonBlueprint, salonCopy, salonSource } from "@/test/site-fixtures";
import { AiCallError } from "./ai/claude";
import { proposeAiEdit, type ProposalWriter } from "./ai-edit";
import { saveContent } from "./content";
import { listVersions, restoreVersion } from "./versions";

setupTestDatabase();

const owner: SessionUser = {
  id: new Types.ObjectId().toString(),
  email: "o@x.ge",
  name: "o",
  emailVerified: true,
  role: "user",
  status: "active",
  locale: "ka",
};
const usage = { model: "claude-opus-5-5", inputTokens: 2000, outputTokens: 300, cacheReadTokens: 0, cacheWriteTokens: 0 };

async function siteWithContent() {
  const site = await Website.create({ userId: owner.id, businessName: "x", businessType: "beauty_salon", status: "ready" });
  const media = await Media.create({ websiteId: site._id, userId: owner.id, storageKey: "k", widths: [640], url: "u", role: "interior", mimeType: "image/webp", sizeBytes: 1 });
  const sourceMedia = [{ id: String(media._id), role: "interior" as const, order: 0 }];
  const content = assembleSite(planContent(salonBlueprint(), salonSource(), sourceMedia), salonSource(), sourceMedia, salonCopy());
  await Website.updateOne({ _id: site._id }, { content });
  return String(site._id);
}

function writer(...answers: (EditProposal | AiCallError)[]) {
  const calls: Parameters<ProposalWriter>[0][] = [];
  const fn: ProposalWriter = async (call) => {
    calls.push(call);
    const next = answers.shift();
    if (!next) throw new Error("unexpected call");
    if (next instanceof AiCallError) throw next;
    return { data: next, usage };
  };
  return { fn, calls };
}

const heroHeading: EditProposal = {
  summary: { ka: "სათაური შევცვალე." },
  operations: [{ op: "set_text", nodeId: "hero", field: "heading", value: { ka: "ახალი სათაური" } }],
};

describe("proposeAiEdit", () => {
  it("returns a validated proposal for the selection without saving it, and charges one edit", async () => {
    const id = await siteWithContent();
    const { fn, calls } = writer(heroHeading);
    const proposal = await proposeAiEdit(owner, id, { instruction: "უფრო მოკლე სათაური", selection: ["hero"], baseRevision: 0 }, fn);

    expect(proposal.changed).toEqual(["hero"]);
    expect(proposal.operation).toBe("edit");
    expect(JSON.stringify(proposal.content)).toContain("ახალი სათაური");
    // Only the selected node is sent, plus the request.
    const sent = JSON.parse(calls[0].userMessage.slice(calls[0].userMessage.indexOf("{")));
    expect(sent.nodes.map((n: { nodeId: string }) => n.nodeId)).toEqual(["hero"]);
    expect(sent.ownerRequest).toBe("უფრო მოკლე სათაური");

    const stored = await Website.findById(id).lean();
    expect(JSON.stringify(stored!.content)).not.toContain("ახალი სათაური");
    expect(await AiUsage.find({ websiteId: id }).lean()).toMatchObject([{ operation: "edit", status: "succeeded", inputTokens: 2000 }]);
  });

  it("counts a whole-site request as a major edit and sends the theme", async () => {
    const id = await siteWithContent();
    const { fn, calls } = writer({ summary: { ka: "ok" }, operations: [] });
    const proposal = await proposeAiEdit(owner, id, { instruction: "უფრო თანამედროვე", selection: [], baseRevision: 0 }, fn);
    expect(proposal.operation).toBe("major_edit");
    expect(proposal.changed).toEqual([]);
    expect(calls[0].userMessage).toContain('"theme"');
  });

  it("enforces the monthly allowance before calling the AI", async () => {
    const id = await siteWithContent();
    await PlatformSettings.create({ ...DEFAULT_PLATFORM_SETTINGS, aiLimits: { ...DEFAULT_PLATFORM_SETTINGS.aiLimits, edit: 1 } });
    await proposeAiEdit(owner, id, { instruction: "მოკლე", selection: ["hero"], baseRevision: 0 }, writer(heroHeading).fn);
    const second = writer(heroHeading);
    await expect(
      proposeAiEdit(owner, id, { instruction: "მოკლე", selection: ["hero"], baseRevision: 0 }, second.fn),
    ).rejects.toMatchObject({ details: { reason: "ai_limit" } });
    expect(second.calls).toHaveLength(0);
  });

  it("refuses stale revisions, unknown nodes, long requests and other owners", async () => {
    const id = await siteWithContent();
    const w = writer();
    const req = (extra: object) => ({ instruction: "მოკლე", selection: ["hero"], baseRevision: 0, ...extra });
    await expect(proposeAiEdit(owner, id, req({ baseRevision: 3 }), w.fn)).rejects.toMatchObject({ details: { reason: "stale_revision" } });
    await expect(proposeAiEdit(owner, id, req({ selection: ["nope"] }), w.fn)).rejects.toMatchObject({ details: { selection: ["unknown_node"] } });
    await expect(proposeAiEdit(owner, id, req({ instruction: "ა".repeat(3000) }), w.fn)).rejects.toMatchObject({
      details: { instruction: ["too_long"] },
    });
    await expect(proposeAiEdit({ ...owner, id: new Types.ObjectId().toString() }, id, req({}), w.fn)).rejects.toMatchObject({ code: "not_found" });
    await expect(proposeAiEdit(owner, id, req({}), null)).rejects.toMatchObject({ details: { reason: "ai_unavailable" } });
    expect(w.calls).toHaveLength(0);
    expect(await AiUsage.countDocuments()).toBe(0);
  });

  it("retries an unusable answer once, then fails without charging the allowance", async () => {
    const id = await siteWithContent();
    const bad = () => new AiCallError("invalid_output", usage);
    const { fn, calls } = writer(bad(), bad());
    await expect(proposeAiEdit(owner, id, { instruction: "მოკლე", selection: ["hero"], baseRevision: 0 }, fn)).rejects.toMatchObject({
      details: { reason: "ai_failed", code: "invalid_output" },
    });
    expect(calls).toHaveLength(2);
    // Real cost is still recorded.
    expect(await AiUsage.findOne({ websiteId: id }).lean()).toMatchObject({ status: "failed", inputTokens: 4000 });
  });
});

describe("applying and restoring", () => {
  it("saves an applied proposal as its own version, and restores an earlier one", async () => {
    const id = await siteWithContent();
    const original = (await Website.findById(id).lean())!.content;
    await saveContent(owner.id, id, { content: original, baseRevision: 0 });

    const proposal = await proposeAiEdit(owner, id, { instruction: "მოკლე", selection: ["hero"], baseRevision: 1 }, writer(heroHeading).fn);
    const { revision } = await saveContent(owner.id, id, {
      content: proposal.content,
      baseRevision: 1,
      source: "ai_edit",
      note: "მოკლე",
    });
    expect(revision).toBe(2);

    const versions = await listVersions(owner.id, id);
    expect(versions.map((v) => [v.versionNumber, v.source, v.note])).toEqual([
      [2, "ai_edit", "მოკლე"],
      [1, "manual", null],
    ]);

    const restored = await restoreVersion(owner.id, id, 1, { baseRevision: 2 });
    expect(restored.revision).toBe(3);
    expect(JSON.stringify(restored.content)).not.toContain("ახალი სათაური");
    expect((await WebsiteVersion.findOne({ websiteId: id }).sort({ versionNumber: -1 }).lean())).toMatchObject({ source: "restore", note: "1" });

    await expect(restoreVersion(owner.id, id, 1, { baseRevision: 2 })).rejects.toMatchObject({ details: { reason: "stale_revision" } });
    await expect(restoreVersion(owner.id, id, 99, { baseRevision: 3 })).rejects.toMatchObject({ code: "not_found" });
  });

  it("refuses to restore a version whose photos were deleted", async () => {
    const id = await siteWithContent();
    const content = (await Website.findById(id).lean())!.content;
    await saveContent(owner.id, id, { content, baseRevision: 0 });
    await Media.deleteMany({ websiteId: id });
    await expect(restoreVersion(owner.id, id, 1, { baseRevision: 1 })).rejects.toMatchObject({ details: { reason: "version_unusable" } });
  });
});
