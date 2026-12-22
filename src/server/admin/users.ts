import "server-only";
import type { Types } from "mongoose";
import { z } from "zod";
import { USER_ROLES, USER_STATUSES, type AdminActionType, type UserRole } from "@/lib/domain";
import { User, type UserDoc } from "@/models/user";
import { Website } from "@/models/website";
import type { SessionUser } from "@/server/access";
import { ApiError } from "@/server/api";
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
]);

/** Suspends or restores an account, or gives or takes admin rights. */
export async function changeUser(admin: SessionUser, id: string, change: z.infer<typeof userChangeSchema>): Promise<void> {
  const target = await getAdminUser(id);
  // Nobody can lock themselves out, so a working admin account always remains.
  if (target.id === admin.id) throw new ApiError("conflict", { reason: "own_account" });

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
