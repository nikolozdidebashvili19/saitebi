import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import type { AiOperation } from "@/lib/domain";
import { usagePeriod } from "@/lib/period";
import { AiUsage } from "@/models/ai-usage";
import { Subscription } from "@/models/subscription";
import { Website } from "@/models/website";
import { setupTestDatabase } from "@/test/mongo";
import { listWebsiteSummaries } from "./website-dto";

setupTestDatabase();

const userId = new Types.ObjectId();

async function site(name: string, extra: Record<string, unknown> = {}) {
  return Website.create({ userId, businessName: name, businessType: "cafe", ...extra });
}

function usage(
  websiteId: Types.ObjectId,
  operation: AiOperation,
  status: "reserved" | "succeeded" | "failed",
  period = usagePeriod(),
) {
  return AiUsage.create({ userId, websiteId, operation, status, period });
}

describe("listWebsiteSummaries", () => {
  it("counts this month's reserved and successful AI requests only", async () => {
    const a = await site("A");
    const b = await site("B");
    await usage(a._id, "edit", "succeeded");
    await usage(a._id, "edit", "reserved");
    await usage(a._id, "edit", "failed");
    await usage(a._id, "edit", "succeeded", "2000-01");
    await usage(a._id, "major_edit", "succeeded");
    await usage(b._id, "edit", "succeeded");

    const summaries = await listWebsiteSummaries(String(userId));
    const sa = summaries.find((s) => s.businessName === "A")!;
    expect(sa.aiUsage).toEqual({
      generation: { used: 0, limit: 1 },
      edit: { used: 2, limit: 40 },
      major_edit: { used: 1, limit: 5 },
    });
    expect(summaries.find((s) => s.businessName === "B")!.aiUsage.edit.used).toBe(1);
  });

  it("shows only the live subscription", async () => {
    const a = await site("A");
    const trialEnd = new Date("2027-01-21T00:00:00Z");
    await Subscription.create({ userId, websiteId: a._id, provider: "t", status: "canceled", priceMinor: 5000 });
    await Subscription.create({ userId, websiteId: a._id, provider: "t", status: "trialing", priceMinor: 5000, trialEnd });

    const [summary] = await listWebsiteSummaries(String(userId));
    expect(summary.subscription).toEqual({
      status: "trialing",
      trialEnd: trialEnd.toISOString(),
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      priceMinor: 5000,
      currency: "GEL",
      graceUntil: null,
    });
  });

  it("exposes a URL only for published sites with an active subscription", async () => {
    await site("Draft", { subdomain: "draft" });
    const live = await site("Live", { subdomain: "live", deployment: { status: "published" } });
    const unpaid = await site("Unpaid", { subdomain: "unpaid", deployment: { status: "published" } });
    await Subscription.create({ userId, websiteId: live._id, provider: "t", status: "active", priceMinor: 5000 });
    await Subscription.create({ userId, websiteId: unpaid._id, provider: "t", status: "expired", priceMinor: 5000 });
    const summaries = await listWebsiteSummaries(String(userId));
    expect(summaries.find((s) => s.businessName === "Draft")!.url).toBeNull();
    expect(summaries.find((s) => s.businessName === "Live")!.url).toBe("http://live.localhost:3000");
    expect(summaries.find((s) => s.businessName === "Unpaid")).toMatchObject({ url: null, deploymentStatus: "suspended" });
  });
});
