import "server-only";
import { createHmac } from "node:crypto";
import { AiLock } from "@/models/ai-lock";
import { Subscription } from "@/models/subscription";
import { UsedTrial } from "@/models/used-trial";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import { getStorage } from "@/server/storage";
import { deleteOwnedWebsite, toObjectId } from "@/server/websites";

/**
 * What must happen before an account can be deleted. Better Auth
 * (src/server/auth.ts) confirms the owner by email, runs `deleteAccountData`
 * and then removes the user, its sessions and its sign-in methods.
 */

/** Why an account cannot be deleted right now; also the error code sent to the browser. */
export type DeletionBlocker = "ACCOUNT_SUSPENDED" | "ACCOUNT_IS_ADMIN" | "SUBSCRIPTION_ACTIVE";

export async function deletionBlocker(userId: string): Promise<DeletionBlocker | null> {
  const _id = toObjectId(userId);
  const [user, renewing] = await Promise.all([
    User.findById(_id, { role: 1, status: 1 }).lean(),
    Subscription.exists({ userId: _id, live: true, status: { $ne: "incomplete" }, cancelAtPeriodEnd: false }),
  ]);
  if (user?.status === "suspended") return "ACCOUNT_SUSPENDED";
  // Another admin takes the role away first, so a working admin account always remains.
  if (user?.role === "admin") return "ACCOUNT_IS_ADMIN";
  // Nobody may be billed for an account that no longer exists.
  return renewing ? "SUBSCRIPTION_ACTIVE" : null;
}

function emailHash(email: string, secret: string): string {
  return createHmac("sha256", secret).update(`used-trial:${email.toLowerCase()}`).digest("hex");
}

/** When a deleted account with this address used its free month. */
export async function earlierTrial(email: string, secret: string): Promise<Date | null> {
  const used = await UsedTrial.findById(emailHash(email, secret)).lean();
  return used?.usedAt ?? null;
}

/**
 * Deletes all websites of an account with everything stored for them.
 * Payment records and AI usage stay for the books; they hold ids, not names
 * or addresses. Safe to repeat when it fails halfway.
 */
export async function deleteAccountData(userId: string, secret: string): Promise<void> {
  const _id = toObjectId(userId);
  const user = await User.findById(_id, { email: 1, trialUsedAt: 1 }).lean();
  if (user?.trialUsedAt) {
    await UsedTrial.updateOne({ _id: emailHash(user.email, secret) }, { $setOnInsert: { usedAt: user.trialUsedAt } }, { upsert: true });
  }

  const files: string[] = [];
  for (const site of await Website.find({ userId: _id }, { _id: 1 }).lean()) {
    files.push(...(await deleteOwnedWebsite(userId, String(site._id))).storageKeys);
  }
  await Promise.all([
    Subscription.deleteMany({ userId: _id, status: "incomplete" }),
    AiLock.deleteOne({ _id }),
    // Belongs to Better Auth: unused links for a new password or for this deletion.
    User.db.collection("verifications").deleteMany({ value: userId }),
  ]);
  // The websites are already gone, so a storage error is logged and does not stop the deletion.
  if (files.length) {
    await getStorage()
      .delete(files)
      .catch((error: unknown) => console.error(`Failed to delete files of account ${userId}`, error));
  }
}
