import mongoose, { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminSettingsSchema } from "@/lib/admin-settings";
import { shiftPeriod, usagePeriod } from "@/lib/period";
import { AdminAction } from "@/models/admin-action";
import { AiUsage } from "@/models/ai-usage";
import { PlatformSettings } from "@/models/platform-settings";
import { PublishedSite } from "@/models/published-site";
import { Subscription } from "@/models/subscription";
import { Template } from "@/models/template";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import type { SessionUser } from "@/server/access";
import { reserveAiUsage } from "@/server/ai-usage";
import { createAuth } from "@/server/auth";
import { trialDaysFor } from "@/server/billing/billing";
import type { EmailMessage } from "@/server/email/mailer";
import { findPublishedSite, isOnline } from "@/server/published-site";
import { publishWebsite } from "@/server/publishing";
import { getPlatformSettings } from "@/server/settings";
import { seedTemplates } from "@/server/template-seed";
import { setupTestDatabase } from "@/test/mongo";
import { getAiReport } from "./ai-usage";
import { listAuditLog } from "./audit";
import { listParams } from "./list";
import { changeSettings, changeTemplate, getAdminSettings } from "./settings";
import { getSubscriptionStats, listSubscriptions } from "./subscriptions";
import { changeUser, listUsers, USER_FILTERS, userChangeSchema } from "./users";
import { changeWebsite, getAdminWebsite, listAllWebsites } from "./websites";

process.env.PLATFORM_ROOT_DOMAIN ??= "localhost:3000";
setupTestDatabase();

const DAY = 24 * 60 * 60 * 1000;
const all = { q: "", filter: "all", page: 1 } as const;
const reason = (value: string) => ({ details: { reason: value } });
const actions = async () => (await AdminAction.find().sort({ createdAt: 1, _id: 1 }).lean()).map((a) => a.action);

let admin: SessionUser;
const newUser = (email: string, more: object = {}) => User.create({ email, name: email.split("@")[0], emailVerified: true, ...more });
beforeEach(async () => {
  const { _id, email } = await newUser("admin@x.ge", { role: "admin" });
  admin = { id: String(_id), email, name: "admin", emailVerified: true, role: "admin", status: "active", locale: "ka" };
});

async function newSite(more: object = {}) {
  const owner = await newUser(`${new Types.ObjectId()}@x.ge`);
  const site = await Website.create({ userId: owner._id, businessName: "სალონი", businessType: "beauty_salon", ...more });
  return { owner, site, id: String(site._id) };
}
const subscribe = (site: { _id: Types.ObjectId; userId: Types.ObjectId }, more: object = {}) =>
  Subscription.create({
    userId: site.userId, websiteId: site._id, provider: "test", status: "active", priceMinor: 5000, currency: "GEL", currentPeriodEnd: new Date(Date.now() + 10 * DAY), ...more,
  });
async function publishedSite() {
  const made = await newSite({ subdomain: `s-${new Types.ObjectId()}`, deployment: { status: "published" } });
  await subscribe(made.site);
  await PublishedSite.collection.insertOne({ websiteId: made.site._id, media: [], publishedAt: new Date() });
  return made;
}

describe("users", () => {
  it("lists, searches literally and filters", async () => {
    await newUser("nino@x.ge");
    await newUser("gio@x.ge", { status: "suspended" });
    const emails = async (params: Record<string, string>) => (await listUsers(listParams(params, USER_FILTERS))).rows.map((u) => u.email).sort();
    expect(await emails({})).toHaveLength(3);
    expect(await emails({ q: "NINO" })).toEqual(["nino@x.ge"]);
    expect(await emails({ q: ".*" })).toEqual([]);
    expect(await emails({ filter: "suspended" })).toEqual(["gio@x.ge"]);
    expect(await emails({ filter: "admins", page: "99" })).toEqual(["admin@x.ge"]);
    expect(await emails({ filter: "nonsense", page: "-1" })).toHaveLength(3);
  });

  it("suspends and restores accounts and gives and takes admin rights, with a log", async () => {
    const user = await newUser("nino@x.ge");
    const id = String(user._id);
    await changeUser(admin, id, { status: "suspended" });
    await changeUser(admin, id, { status: "suspended" });
    expect(await User.findById(id).lean()).toMatchObject({ status: "suspended", role: "user" });
    await changeUser(admin, id, { status: "active" });
    await changeUser(admin, id, { role: "admin" });
    await changeUser(admin, id, { role: "user" });
    // Repeating a change does nothing and logs nothing.
    expect(await actions()).toEqual(["user_suspended", "user_restored", "admin_granted", "admin_revoked"]);
    expect((await listAuditLog(1)).rows[0]).toMatchObject({ adminEmail: "admin@x.ge", targetLabel: "nino@x.ge", byCommandLine: false });
  });

  it("does not let admins change themselves, or promote an unconfirmed address", async () => {
    await expect(changeUser(admin, admin.id, { status: "suspended" })).rejects.toMatchObject(reason("own_account"));
    await expect(changeUser(admin, admin.id, { role: "user" })).rejects.toMatchObject(reason("own_account"));
    const user = await newUser("new@x.ge", { emailVerified: false });
    await expect(changeUser(admin, String(user._id), { role: "admin" })).rejects.toMatchObject(reason("email_not_verified"));
    await expect(changeUser(admin, String(new Types.ObjectId()), { role: "admin" })).rejects.toMatchObject({ code: "not_found" });
    expect(await actions()).toEqual([]);
  });
});

describe("changing an owner's email", () => {
  const sent: EmailMessage[] = [];
  const mailer = { send: async (message: EmailMessage) => void sent.push(message) };
  const newAuth = () =>
    createAuth({ db: mongoose.connection.getClient().db(), transaction: false, mailer, baseURL: "http://localhost:3000", secret: "test-secret-test-secret-test-secret-1234", nextCookies: false });
  const linkToken = (email: string) => sent.filter((m) => m.to === email).at(-1)!.text.match(/reset-password\/(\w+)/)![1];

  it("ends every old way in, and lets the owner back in through the new mailbox", async () => {
    const auth = newAuth();
    const password = "correct-horse-1";
    const signedUp = await auth.api.signUpEmail({ body: { name: "Nino", email: "old@x.ge", password, locale: "en" }, returnHeaders: true });
    const id = signedUp.response.user.id;
    const headers = new Headers({ cookie: signedUp.headers.get("set-cookie")!.split(";")[0] });
    expect((await auth.api.getSession({ headers }))?.user.id).toBe(id);
    await mongoose.connection.collection("accounts").insertOne({ userId: new Types.ObjectId(id), providerId: "google", accountId: "g-1" });
    await auth.api.requestPasswordReset({ body: { email: "old@x.ge", redirectTo: "/reset-password" } });
    const oldToken = linkToken("old@x.ge");

    await changeUser(admin, id, userChangeSchema.parse({ email: " New@X.ge " }), mailer);

    expect(await User.findById(id).lean()).toMatchObject({ email: "new@x.ge", emailVerified: false });
    expect(await auth.api.getSession({ headers })).toBeNull();
    expect(await mongoose.connection.collection("accounts").countDocuments({ userId: new Types.ObjectId(id) })).toBe(0);
    for (const email of ["old@x.ge", "new@x.ge"]) await expect(auth.api.signInEmail({ body: { email, password } })).rejects.toBeTruthy();
    await expect(auth.api.resetPassword({ body: { token: oldToken, newPassword: "attacker-pass-9" } })).rejects.toMatchObject({ body: { code: "INVALID_TOKEN" } });
    const notice = sent.filter((m) => m.to === "old@x.ge").at(-1)!;
    expect(notice.subject).toBe("The email of your Saiti account was changed");
    expect(notice.text + notice.html).not.toContain("new@x.ge");

    await auth.api.requestPasswordReset({ body: { email: "new@x.ge", redirectTo: "/reset-password" } });
    await auth.api.resetPassword({ body: { token: linkToken("new@x.ge"), newPassword: "brand-new-pass-9" } });
    expect((await auth.api.signInEmail({ body: { email: "new@x.ge", password: "brand-new-pass-9" } })).user.id).toBe(id);

    expect((await listAuditLog(1)).rows).toMatchObject([
      { action: "user_email_changed", adminEmail: "admin@x.ge", targetLabel: "old@x.ge", changes: [{ field: "email", from: "old@x.ge", to: "new@x.ge" }] },
    ]);
  });

  it("refuses taken and invalid addresses, admins and the admin's own account", async () => {
    const id = String((await newUser("nino@x.ge"))._id);
    const other = String((await newUser("other-admin@x.ge", { role: "admin" }))._id);
    await newUser("taken@x.ge");
    await expect(changeUser(admin, id, { email: "taken@x.ge" }, mailer)).rejects.toMatchObject(reason("email_taken"));
    await expect(changeUser(admin, other, { email: "free@x.ge" }, mailer)).rejects.toMatchObject(reason("target_is_admin"));
    await expect(changeUser(admin, admin.id, { email: "free@x.ge" }, mailer)).rejects.toMatchObject(reason("own_account"));
    await changeUser(admin, id, { email: "nino@x.ge" }, mailer);
    expect(userChangeSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
    expect(userChangeSchema.safeParse({ email: "a@x.ge", role: "admin" }).success).toBe(false);
    expect(await actions()).toEqual([]);
  });

  it("keeps the change when the notice cannot be sent", async () => {
    const id = String((await newUser("nino@x.ge"))._id);
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await changeUser(admin, id, { email: "new@x.ge" }, { send: async () => { throw new Error("down"); } });
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
    expect((await User.findById(id).lean())?.email).toBe("new@x.ge");
    expect(await actions()).toEqual(["user_email_changed"]);
  });
});

describe("websites", () => {
  it("suspends a website at once, keeps its owner from publishing, and restores it", async () => {
    const { site, owner, id } = await publishedSite();
    const online = async () => isOnline((await Website.findById(id).lean())!);
    expect(await online()).toBe(true);

    await changeWebsite(admin, id, { action: "suspend" });
    expect(await online()).toBe(false);
    const session = { ...admin, id: String(owner._id), role: "user" as const };
    await expect(publishWebsite(session, id, { subdomain: site.subdomain })).rejects.toMatchObject(reason("site_suspended"));
    // A failed action leaves no trace in the log.
    await expect(changeWebsite(admin, id, { action: "unpublish" })).rejects.toMatchObject(reason("site_suspended"));
    expect((await listAllWebsites({ ...all, filter: "suspended" })).rows.map((s) => s.id)).toEqual([id]);

    await changeWebsite(admin, id, { action: "restore" });
    expect(await online()).toBe(true);
    expect(await actions()).toEqual(["website_suspended", "website_restored"]);
  });

  it("takes the websites of a suspended account offline until it is restored", async () => {
    const { owner, site, id } = await publishedSite();
    const other = await publishedSite();
    const online = async () => [
      await isOnline((await Website.findById(id).lean())!),
      (await getAdminWebsite(id)).online,
      (await findPublishedSite(site.subdomain!)) !== null,
    ];
    expect(await online()).toEqual([true, true, true]);
    await changeUser(admin, String(owner._id), { status: "suspended" });
    expect(await online()).toEqual([false, false, false]);
    expect((await getAdminWebsite(other.id)).online).toBe(true);
    await changeUser(admin, String(owner._id), { status: "active" });
    expect(await online()).toEqual([true, true, true]);
  });

  it("restores a website that was never online as unpublished", async () => {
    const { id } = await newSite();
    await changeWebsite(admin, id, { action: "suspend" });
    await changeWebsite(admin, id, { action: "restore" });
    expect((await getAdminWebsite(id)).deployment).toBe("unpublished");
  });

  it("takes a website offline", async () => {
    const { id } = await publishedSite();
    await changeWebsite(admin, id, { action: "unpublish" });
    expect(await getAdminWebsite(id)).toMatchObject({ deployment: "unpublished", online: false });
    await expect(changeWebsite(admin, id, { action: "unpublish" })).rejects.toMatchObject(reason("not_published"));
    expect(await actions()).toEqual(["website_unpublished"]);
  });

  it("shows a published website without a running subscription as not online", async () => {
    const { site, id } = await publishedSite();
    await Subscription.updateOne({ websiteId: site._id }, { $set: { currentPeriodEnd: new Date(Date.now() - 5 * DAY) } });
    expect(await getAdminWebsite(id)).toMatchObject({ deployment: "published", online: false, subscription: "active" });
  });
});

describe("subscriptions", () => {
  it("counts by status and sums only revenue that will renew", async () => {
    const add = async (more: object) => subscribe((await newSite()).site, more);
    await add({});
    await add({ priceMinor: 6000 });
    await add({ cancelAtPeriodEnd: true });
    await add({ currentPeriodEnd: new Date(Date.now() - 5 * DAY) });
    await add({ status: "trialing", trialEnd: new Date(Date.now() + DAY) });
    await add({ status: "past_due" });
    await add({ status: "canceled" });
    await add({ status: "incomplete" });
    expect(await getSubscriptionStats()).toEqual({
      counts: { active: 4, trialing: 1, past_due: 1, ended: 1 },
      mrr: [{ currency: "GEL", minor: 11_000 }],
    });
    expect((await listSubscriptions("all", 1)).total).toBe(7);
    expect((await listSubscriptions("past_due", 1)).rows).toMatchObject([{ status: "past_due", website: { name: "სალონი" } }]);
  });
});

describe("AI report", () => {
  it("adds up a month and finds websites close to their limit", async () => {
    await PlatformSettings.create({ ...(await getPlatformSettings()), aiLimits: { generation: 1, edit: 5, major_edit: 5 } });
    const [busy, calm] = [await newSite(), await newSite()];
    const use = (site: typeof busy, n: number, more: object = {}) =>
      AiUsage.insertMany(
        Array.from({ length: n }, () => ({
          userId: site.owner._id, websiteId: site.site._id, operation: "edit", status: "succeeded", period: usagePeriod(), estimatedCostMicroUsd: 10_000, ...more,
        })),
      );
    await use(busy, 4);
    await use(busy, 1, { status: "failed", estimatedCostMicroUsd: 20_000 });
    await use(calm, 3);
    await use(calm, 1, { period: shiftPeriod(usagePeriod(), -1) });

    const report = await getAiReport(usagePeriod());
    expect(report).toMatchObject({ requests: 8, failed: 1, costMicroUsd: 90_000, websites: 2 });
    expect(report.bySite.map((s) => [s.website.id, s.requests, s.costMicroUsd])).toEqual([[busy.id, 5, 60_000], [calm.id, 3, 30_000]]);
    expect(report.byUser[0]).toMatchObject({ email: busy.owner.email, failed: 1 });
    // Failed requests are free for the owner: 4 of 5 used.
    expect(report.nearLimit).toMatchObject([{ website: { id: busy.id }, operation: "edit", used: 4, limit: 5 }]);
    expect(await getAiReport(shiftPeriod(usagePeriod(), -1))).toMatchObject({ requests: 1, nearLimit: null });
  });

  it("moves between months across a year", () => {
    expect(shiftPeriod("2026-01", -1)).toBe("2025-12");
    expect(shiftPeriod("2026-12", 1)).toBe("2027-01");
  });
});

describe("settings", () => {
  it("applies changes to the next request and logs old and new values", async () => {
    const { owner, id } = await newSite();
    await changeSettings(admin, { limitEdit: 0, trialDays: 14, subscriptionPriceMinor: 5000, disabledFeatures: ["map"] });
    expect(await trialDaysFor(String(owner._id))).toBe(14);
    expect((await getPlatformSettings()).aiLimits).toEqual({ generation: 1, edit: 0, major_edit: 5 });
    await expect(reserveAiUsage({ userId: String(owner._id), websiteId: id, operation: "edit" })).rejects.toMatchObject(reason("ai_limit"));

    const log = await listAuditLog(1);
    // The price was sent but not changed.
    expect(log.rows[0].changes).toEqual([
      { field: "limitEdit", from: "40", to: "0" },
      { field: "trialDays", from: "30", to: "14" },
      { field: "disabledFeatures", from: "", to: "map" },
    ]);
    await changeSettings(admin, await getAdminSettings());
    expect(await AdminAction.countDocuments()).toBe(1);
  });

  it("refuses values out of range and unknown settings", () => {
    const bad = [{ subscriptionPriceMinor: 0 }, { trialDays: 1.5 }, { limitEdit: -1 }, { aiGenerationModel: "gpt" }, { disabledFeatures: ["x"] }, { currency: "USD" }, { limitEdit: null }];
    for (const input of bad) expect(adminSettingsSchema.safeParse(input).success, JSON.stringify(input)).toBe(false);
  });

  it("switches designs on and off, but never the last one of a category", async () => {
    await seedTemplates();
    const gyms = await Template.find({ category: "gym" }).lean();
    for (const tpl of gyms.slice(1)) await changeTemplate(admin, String(tpl._id), { isActive: false });
    await expect(changeTemplate(admin, String(gyms[0]._id), { isActive: false })).rejects.toMatchObject(reason("last_template"));
    await changeTemplate(admin, String(gyms[1]._id), { isActive: true });
    expect(await Template.countDocuments({ category: "gym", isActive: true })).toBe(2);
    expect((await actions()).at(-1)).toBe("template_enabled");
  });
});
