import "server-only";
import type { Types } from "mongoose";
import type { AdminActionType } from "@/lib/domain";
import { AdminAction } from "@/models/admin-action";
import { User } from "@/models/user";
import type { SessionUser } from "@/server/access";
import { pageOf, type Page } from "./list";

interface Change {
  field: string;
  from: string;
  to: string;
}

/**
 * Runs an admin's change with its audit entry. The entry is written first, so
 * nothing can change without a trace, and removed if the change fails.
 */
export async function audited<T>(
  admin: SessionUser,
  entry: { action: AdminActionType; targetId?: Types.ObjectId; targetLabel?: string; changes?: Change[] },
  change: () => Promise<T>,
): Promise<T> {
  const { _id } = await AdminAction.create({ ...entry, adminId: admin.id });
  try {
    return await change();
  } catch (error) {
    await AdminAction.deleteOne({ _id }).catch((e: unknown) => console.error("Could not remove the audit entry of a failed action", e));
    throw error;
  }
}

export interface AuditRow {
  id: string;
  action: AdminActionType;
  /** Null when the account no longer exists, or for the command line. */
  adminEmail: string | null;
  byCommandLine: boolean;
  targetId: string | null;
  targetLabel: string;
  changes: Change[];
  createdAt: string;
}

export async function listAuditLog(page: number): Promise<Page<AuditRow>> {
  const { docs, info } = await pageOf(AdminAction, {}, page);
  const admins = await User.find({ _id: { $in: docs.flatMap((d) => d.adminId ?? []) } }, { email: 1 }).lean();
  const emails = new Map(admins.map((a) => [String(a._id), a.email]));
  return {
    ...info,
    rows: docs.map((d) => ({
      id: String(d._id),
      action: d.action,
      adminEmail: emails.get(String(d.adminId)) ?? null,
      byCommandLine: !d.adminId,
      targetId: d.targetId ? String(d.targetId) : null,
      targetLabel: d.targetLabel,
      changes: d.changes.map(({ field, from, to }) => ({ field, from, to })),
      createdAt: d.createdAt.toISOString(),
    })),
  };
}
