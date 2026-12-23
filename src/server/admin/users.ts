import "server-only";
import type { Types } from "mongoose";
import { z } from "zod";
import { USER_ROLES, USER_STATUSES, type AdminActionType, type UserRole } from "@/lib/domain";
import { getServerEnv } from "@/lib/env";
import { User, type UserDoc } from "@/models/user";
import { Website } from "@/models/website";
import type { SessionUser } from "@/server/access";
import { alertOperator } from "@/server/alerts";
import { ApiError } from "@/server/api";
import { getMailer, type Mailer } from "@/server/email/mailer";
import { emailChangedEmail } from "@/server/email/templates";
import { toObjectId } from "@/server/websites";
import { audited } from "./audit";
import { contains, pageOf, type ListParams, type Page } from "./list";

export const USER_FILTERS = ["all", "suspended", "admins"] as const;
export type UserFilter = (typeof USER_FILTERS)[number];

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  suspended: boolean;
  trialUsedAt: string | null;
  createdAt: string;
}

function toAdminUser(user: UserDoc & { _id: Types.ObjectId }): AdminUser {
  return {
    id: String(user._id),
    name: user.name ?? "",
    email: user.email,
    emailVerified: Boolean(user.emailVerified),
    role: user.role === "admin" ? "admin" : "user",
    suspended: user.status === "suspended",
    trialUsedAt: user.trialUsedAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function listUsers({ q, filter, page }: ListParams<UserFilter>): Promise<Page<AdminUser & { websites: number }>> {
  const where = {
    ...(q && { $or: [{ email: contains(q) }, { name: contains(q) }] }),
    ...(filter === "suspended" && { status: "suspended" }),
    ...(filter === "admins" && { role: "admin" }),
  };
  const { docs, info } = await pageOf(User, where, page);
  const counts = await Website.aggregate<{ _id: Types.ObjectId; n: number }>([
    { $match: { userId: { $in: docs.map((u) => u._id) } } },
    { $group: { _id: "$userId", n: { $sum: 1 } } },
  ]);
  const websites = new Map(counts.map((c) => [String(c._id), c.n]));
  return { ...info, rows: docs.map((u) => ({ ...toAdminUser(u), websites: websites.get(String(u._id)) ?? 0 })) };
}

export async function getAdminUser(id: string): Promise<AdminUser> {
  const user = await User.findById(toObjectId(id)).lean();
  if (!user) throw new ApiError("not_found");
  return toAdminUser(user);
}

export const userChangeSchema = z.union([
  z.strictObject({ status: z.enum(USER_STATUSES) }),
  z.strictObject({ role: z.enum(USER_ROLES) }),
  z.strictObject({ email: z.string().trim().toLowerCase().max(254).pipe(z.email()) }),
]);

/** Suspends or restores an account, gives or takes admin rights, or moves the account to another email address. */
export async function changeUser(admin: SessionUser, id: string, change: z.infer<typeof userChangeSchema>, mailer?: Mailer): Promise<void> {
  const target = await getAdminUser(id);
  // Nobody can lock themselves out, so a working admin account always remains.
  if (target.id === admin.id) throw new ApiError("conflict", { reason: "own_account" });

  if ("email" in change) return changeEmail(admin, target, change.email, mailer);

  let action: AdminActionType;
  if ("status" in change) {
    if ((change.status === "suspended") === target.suspended) return;
    action = change.status === "suspended" ? "user_suspended" : "user_restored";
  } else {
    if (change.role === target.role) return;
    // An unconfirmed address may belong to someone else.
    if (change.role === "admin" && !target.emailVerified) throw new ApiError("conflict", { reason: "email_not_verified" });
    action = change.role === "admin" ? "admin_granted" : "admin_revoked";
  }
  const _id = toObjectId(id);
  await audited(admin, { action, targetId: _id, targetLabel: target.email }, () => User.updateOne({ _id }, { $set: change }));
}

/**
 * For owners who lost access to their mailbox. Every existing way into the
 * account ends, so only someone who can read the new mailbox gets back in,
 * by asking for a password link there.
 */
async function changeEmail(admin: SessionUser, target: AdminUser, email: string, mailer?: Mailer): Promise<void> {
  if (email === target.email) return;
  // Taking over an admin's account this way would hand over the whole platform.
  if (target.role === "admin") throw new ApiError("conflict", { reason: "target_is_admin" });
  if (await User.exists({ email })) throw new ApiError("conflict", { reason: "email_taken" });

  const _id = toObjectId(target.id);
  const entry = { action: "user_email_changed", targetId: _id, targetLabel: target.email, changes: [{ field: "email", from: target.email, to: email }] } as const;
  const before = await audited(admin, { ...entry, changes: [...entry.changes] }, async () => {
    // These collections belong to Better Auth (src/server/auth.ts).
    const { db } = User;
    await db.collection("accounts").deleteMany({ userId: _id });
    await db.collection("sessions").deleteMany({ userId: _id });
    await db.collection("verifications").deleteMany({ identifier: /^reset-password:/, value: target.id });
    return User.findOneAndUpdate({ _id }, { $set: { email, emailVerified: false } }).lean();
  });

  // The change is done; a notice that cannot be sent must not make it look failed.
  try {
    await (mailer ?? getMailer()).send(emailChangedEmail({ email: target.email, name: target.name, locale: before?.locale }, getServerEnv().SUPPORT_EMAIL));
  } catch (error) {
    console.error("[admin] email-changed notice failed", error);
    await alertOperator("email-changed-notice", "Could not tell an owner's old address that their email was changed", error);
  }
}
