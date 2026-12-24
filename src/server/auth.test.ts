import mongoose, { type Types } from "mongoose";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { SiteMessage } from "@/models/site-message";
import { Subscription } from "@/models/subscription";
import { UsedTrial } from "@/models/used-trial";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import { trialDaysFor } from "./billing/billing";
import { setupTestDatabase } from "@/test/mongo";
import { createAuth, type Auth } from "./auth";
import type { EmailMessage } from "./email/mailer";

setupTestDatabase();

const SECRET = "test-secret-test-secret-test-secret-1234";
const sent: EmailMessage[] = [];
let auth: Auth;

beforeAll(() => {
  auth = createAuth({
    db: mongoose.connection.getClient().db(),
    transaction: false, // the in-memory server is not a replica set
    mailer: { send: async (message) => void sent.push(message) },
    baseURL: "http://localhost:3000",
    secret: SECRET,
    nextCookies: false,
  });
});

/** The same accounts, but no email gets through. */
const brokenMail = () =>
  createAuth({
    db: mongoose.connection.getClient().db(), transaction: false, mailer: { send: async () => { throw new Error("down"); } }, baseURL: "http://localhost:3000", secret: SECRET, nextCookies: false,
  });

function lastLinkTo(email: string): URL {
  const message = sent.filter((m) => m.to === email).at(-1);
  if (!message) throw new Error(`no email sent to ${email}`);
  const match = message.text.match(/https?:\/\/\S+/);
  if (!match) throw new Error("email has no link");
  return new URL(match[0]);
}

async function signUp(email: string, password = "correct-horse-1", locale = "ka") {
  return auth.api.signUpEmail({ body: { name: "ნინო", email, password, locale } });
}

describe("sign up", () => {
  it("creates an active, non-admin user readable through the User model", async () => {
    await signUp("owner@example.ge");
    const user = await User.findOne({ email: "owner@example.ge" }).lean();
    expect(user).toMatchObject({ role: "user", status: "active", emailVerified: false, locale: "ka" });
  });

  it("sends the verification email in the user's language", async () => {
    await signUp("ka@example.ge", "correct-horse-1", "ka");
    await signUp("en@example.ge", "correct-horse-1", "en");
    expect(sent.find((m) => m.to === "ka@example.ge")?.subject).toBe("დაადასტურეთ ელფოსტა");
    expect(sent.find((m) => m.to === "en@example.ge")?.subject).toBe("Confirm your email");
  });

  it("cannot be used to grant admin or bypass suspension", async () => {
    const body = { name: "x", email: "sneaky@example.ge", password: "correct-horse-1", role: "admin", status: "active" };
    // Cast: these fields are deliberately outside the allowed sign-up input.
    await auth.api.signUpEmail({ body: body as never });
    const user = await User.findOne({ email: "sneaky@example.ge" }).lean();
    expect(user?.role).toBe("user");
    expect(await User.countDocuments({ role: "admin" })).toBe(0);
  });

  it("rejects short passwords", async () => {
    await expect(signUp("short@example.ge", "short")).rejects.toMatchObject({
      body: { code: "PASSWORD_TOO_SHORT" },
    });
  });

  it("rejects duplicate emails", async () => {
    await signUp("dup@example.ge");
    await expect(signUp("dup@example.ge")).rejects.toBeTruthy();
    expect(await User.countDocuments({ email: "dup@example.ge" })).toBe(1);
  });
});

describe("sign in", () => {
  it("accepts the right password and rejects the wrong one", async () => {
    await signUp("login@example.ge");
    const ok = await auth.api.signInEmail({ body: { email: "login@example.ge", password: "correct-horse-1" } });
    expect(ok.user.email).toBe("login@example.ge");
    await expect(
      auth.api.signInEmail({ body: { email: "login@example.ge", password: "wrong-password" } }),
    ).rejects.toMatchObject({ body: { code: "INVALID_EMAIL_OR_PASSWORD" } });
  });

  it("refuses suspended accounts", async () => {
    await signUp("banned@example.ge");
    await User.updateOne({ email: "banned@example.ge" }, { status: "suspended" });
    await expect(
      auth.api.signInEmail({ body: { email: "banned@example.ge", password: "correct-horse-1" } }),
    ).rejects.toMatchObject({ body: { code: "ACCOUNT_SUSPENDED" } });
  });

  it("reports suspension on existing sessions so guards can reject them", async () => {
    await signUp("later@example.ge");
    const { headers } = await auth.api.signInEmail({
      body: { email: "later@example.ge", password: "correct-horse-1" },
      returnHeaders: true,
    });
    const cookie = headers.get("set-cookie")!.split(";")[0];
    await User.updateOne({ email: "later@example.ge" }, { status: "suspended" });

    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    expect(session?.user.status).toBe("suspended");
  });
});

describe("rate limits", () => {
  it("stop password guessing, per address", async () => {
    await signUp("target@example.ge");
    const limited = createAuth({
      db: mongoose.connection.getClient().db(), transaction: false, mailer: { send: async () => {} }, baseURL: "http://localhost:3000", secret: SECRET, nextCookies: false, rateLimit: true,
    });
    const attempt = async (ip: string) =>
      (
        await limited.handler(
          new Request("http://localhost:3000/api/auth/sign-in/email", {
            method: "POST",
            headers: { "content-type": "application/json", origin: "http://localhost:3000", "x-forwarded-for": ip },
            body: JSON.stringify({ email: "target@example.ge", password: "wrong-password" }),
          }),
        )
      ).status;
    const results: number[] = [];
    for (let i = 0; i < 6; i++) results.push(await attempt("203.0.113.7"));
    expect(results).toEqual([401, 401, 401, 401, 401, 429]);
    expect(await attempt("203.0.113.8")).toBe(401);
  });
});

describe("email verification", () => {
  it("leaves out a name that carries a link", async () => {
    const text = async (name: string, email: string) => {
      await auth.api.signUpEmail({ body: { name, email, password: "correct-horse-1" } });
      return sent.filter((m) => m.to === email).at(-1)!.text;
    };
    expect(await text("ნინო", "n1@example.ge")).toContain("ნინო");
    for (const [i, name] of ["win at evil.example", "https://evil.example/x"].entries()) expect(await text(name, `spam${i}@example.ge`)).not.toContain("evil");
  });

  it("marks the email verified via the emailed link", async () => {
    await signUp("verify@example.ge");
    const token = lastLinkTo("verify@example.ge").searchParams.get("token")!;
    await auth.api.verifyEmail({ query: { token } });
    expect((await User.findOne({ email: "verify@example.ge" }).lean())?.emailVerified).toBe(true);
  });
});

describe("password reset", () => {
  it("replaces the password using the emailed token", async () => {
    await signUp("reset@example.ge");
    await auth.api.requestPasswordReset({
      body: { email: "reset@example.ge", redirectTo: "/reset-password" },
    });
    const token = lastLinkTo("reset@example.ge").pathname.split("/").at(-1)!;
    await auth.api.resetPassword({ body: { token, newPassword: "brand-new-pass-9" } });

    await expect(
      auth.api.signInEmail({ body: { email: "reset@example.ge", password: "correct-horse-1" } }),
    ).rejects.toBeTruthy();
    const ok = await auth.api.signInEmail({ body: { email: "reset@example.ge", password: "brand-new-pass-9" } });
    expect(ok.user.email).toBe("reset@example.ge");
  });

  async function requestToken(target: Auth, email: string) {
    await target.api.requestPasswordReset({ body: { email, redirectTo: "/reset-password" } });
    return lastLinkTo(email).pathname.split("/").at(-1)!;
  }

  it("works once per link and cancels earlier links", async () => {
    await signUp("once@example.ge");
    const earlier = await requestToken(auth, "once@example.ge");
    const token = await requestToken(auth, "once@example.ge");
    await auth.api.resetPassword({ body: { token, newPassword: "brand-new-pass-9" } });
    for (const used of [token, earlier]) {
      await expect(
        auth.api.resetPassword({ body: { token: used, newPassword: "attacker-pass-9" } }),
      ).rejects.toMatchObject({ body: { code: "INVALID_TOKEN" } });
    }
  });

  it("signs out every device and tells the owner", async () => {
    await signUp("notice@example.ge", "correct-horse-1", "en");
    const { headers } = await auth.api.signInEmail({
      body: { email: "notice@example.ge", password: "correct-horse-1" },
      returnHeaders: true,
    });
    const cookie = headers.get("set-cookie")!.split(";")[0];
    const token = await requestToken(auth, "notice@example.ge");
    await auth.api.resetPassword({ body: { token, newPassword: "brand-new-pass-9" } });

    expect(await auth.api.getSession({ headers: new Headers({ cookie }) })).toBeNull();
    expect(sent.at(-1)).toMatchObject({ to: "notice@example.ge", subject: "Your password was changed" });
    expect(lastLinkTo("notice@example.ge").pathname).toBe("/forgot-password");
  });

  it("still changes the password when the notice cannot be sent", async () => {
    await signUp("nomail@example.ge");
    const token = await requestToken(auth, "nomail@example.ge");
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    await brokenMail().api.resetPassword({ body: { token, newPassword: "brand-new-pass-9" } });
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
    const ok = await auth.api.signInEmail({ body: { email: "nomail@example.ge", password: "brand-new-pass-9" } });
    expect(ok.user.email).toBe("nomail@example.ge");
  });

  it("says so when the email cannot be sent", async () => {
    await signUp("unsent@example.ge");
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = brokenMail();
    const notSent = { body: { code: "EMAIL_NOT_SENT" } };
    await expect(broken.api.requestPasswordReset({ body: { email: "unsent@example.ge", redirectTo: "/reset-password" } })).rejects.toMatchObject(notSent);
    const { headers } = await broken.api.signInEmail({ body: { email: "unsent@example.ge", password: "correct-horse-1" }, returnHeaders: true });
    const cookie = headers.get("set-cookie")!.split(";")[0];
    await expect(broken.api.deleteUser({ body: {}, headers: new Headers({ cookie }) })).rejects.toMatchObject(notSent);
    // The account is made even if its verification email fails; it can be sent again.
    const made = await broken.api.signUpEmail({ body: { name: "ნინო", email: "new@example.ge", password: "correct-horse-1" } });
    expect(made.user.email).toBe("new@example.ge");
    logged.mockRestore();
  });

  it("does not reveal whether an account exists", async () => {
    const before = sent.length;
    await expect(
      auth.api.requestPasswordReset({ body: { email: "nobody@example.ge", redirectTo: "/reset-password" } }),
    ).resolves.toBeTruthy();
    expect(sent.length).toBe(before);
  });
});

describe("account deletion", () => {
  const collection = (name: string) => mongoose.connection.getClient().db().collection(name);

  async function account(email: string) {
    await signUp(email, "correct-horse-1", "en");
    const { headers } = await auth.api.signInEmail({ body: { email, password: "correct-horse-1" }, returnHeaders: true });
    const user = (await User.findOne({ email }).lean())!;
    return { user, id: String(user._id), headers: new Headers({ cookie: headers.get("set-cookie")!.split(";")[0] }) };
  }

  async function requestLink({ user, headers }: Awaited<ReturnType<typeof account>>) {
    await auth.api.deleteUser({ body: {}, headers });
    const link = lastLinkTo(user.email);
    expect(link.pathname).toBe("/dashboard/account/delete");
    return link.searchParams.get("token")!;
  }

  const subscription = (userId: Types.ObjectId, websiteId: Types.ObjectId, more: { cancelAtPeriodEnd?: boolean }) =>
    Subscription.create({ userId, websiteId, provider: "test", providerSubscriptionId: String(websiteId), status: "active", priceMinor: 5000, currency: "GEL", ...more });

  it("needs the emailed link, then removes everything of this owner only", async () => {
    const owner = await account("leaving@example.ge");
    const other = await account("staying@example.ge");
    const sites = [];
    for (const { user } of [owner, owner, other]) {
      const site = await Website.create({ userId: user._id, businessName: "კაფე", businessType: "cafe" });
      await SiteMessage.create({ websiteId: site._id, kind: "contact", name: "ანა", message: "გამარჯობა", ipHash: "x" });
      sites.push(site);
    }
    await subscription(owner.user._id, sites[0]._id, { cancelAtPeriodEnd: true });

    const token = await requestLink(owner);
    expect(await Website.countDocuments()).toBe(3);

    await auth.api.deleteUser({ body: { token }, headers: owner.headers });
    expect((await User.find().lean()).map((u) => u.email)).toEqual(["staying@example.ge"]);
    expect((await Website.find().lean()).map((w) => String(w._id))).toEqual([String(sites[2]._id)]);
    expect(await SiteMessage.countDocuments()).toBe(1);
    for (const name of ["sessions", "accounts"]) expect(await collection(name).countDocuments({ userId: owner.user._id })).toBe(0);
    expect(await collection("verifications").countDocuments({ value: owner.id })).toBe(0);
    expect(await auth.api.getSession({ headers: owner.headers })).toBeNull();
    expect(await auth.api.getSession({ headers: other.headers })).not.toBeNull();
    // Payments stay on record.
    expect(await Subscription.countDocuments({ userId: owner.user._id })).toBe(1);
  });

  it("refuses links of other accounts and made-up ones", async () => {
    const owner = await account("victim@example.ge");
    const other = await account("attacker@example.ge");
    const token = await requestLink(owner);
    for (const wrong of [token, "made-up"]) {
      await expect(auth.api.deleteUser({ body: { token: wrong }, headers: other.headers })).rejects.toMatchObject({ body: { code: "INVALID_TOKEN" } });
    }
    await expect(auth.api.deleteUser({ body: { token } })).rejects.toBeTruthy();
    expect(await User.countDocuments()).toBe(2);
  });

  it("deletes nothing while a subscription renews, and never an admin's or a suspended account", async () => {
    const owner = await account("paying@example.ge");
    const site = await Website.create({ userId: owner.user._id, businessName: "კაფე", businessType: "cafe" });
    const sub = await subscription(owner.user._id, site._id, {});
    const refused = async (code: string) => {
      const token = await requestLink(owner);
      await expect(auth.api.deleteUser({ body: { token }, headers: owner.headers })).rejects.toMatchObject({ body: { code } });
      expect([await User.countDocuments(), await Website.countDocuments()]).toEqual([1, 1]);
    };
    await refused("SUBSCRIPTION_ACTIVE");
    await Subscription.updateOne({ _id: sub._id }, { $set: { cancelAtPeriodEnd: true } });
    await User.updateOne({ _id: owner.user._id }, { $set: { role: "admin" } });
    await refused("ACCOUNT_IS_ADMIN");
    await User.updateOne({ _id: owner.user._id }, { $set: { role: "user", status: "suspended" } });
    await refused("ACCOUNT_SUSPENDED");
  });

  it("gives no second free month to someone who signs up again", async () => {
    const remove = async (owner: Awaited<ReturnType<typeof account>>) =>
      auth.api.deleteUser({ body: { token: await requestLink(owner) }, headers: owner.headers });

    const unused = await account("fresh@example.ge");
    await remove(unused);
    expect(await trialDaysFor((await account("fresh@example.ge")).id)).toBeGreaterThan(0);

    const used = await account("again@example.ge");
    await User.updateOne({ _id: used.user._id }, { $set: { trialUsedAt: new Date("2026-01-05") } });
    await remove(used);
    const again = await account("again@example.ge");
    expect(again.user.trialUsedAt).toEqual(new Date("2026-01-05"));
    expect(await trialDaysFor(again.id)).toBe(0);
    // Deleting twice still remembers it, and the address itself is not kept.
    await remove(again);
    expect(await trialDaysFor((await account("again@example.ge")).id)).toBe(0);
    expect(JSON.stringify(await UsedTrial.find().lean())).not.toContain("again@");
  });
});
