import type { UserRole } from "@/lib/domain";
import { ApiError } from "@/server/api";

/** The authenticated user as the rest of the app sees it. */
export interface SessionUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role: UserRole;
  status: "active" | "suspended";
  locale: string;
}

/** Throws unless there is a signed-in, non-suspended user. */
export function assertActiveUser(user: SessionUser | null): SessionUser {
  if (!user) throw new ApiError("unauthorized");
  if (user.status !== "active") throw new ApiError("forbidden", { reason: "account_suspended" });
  return user;
}

/** Throws unless the user is an active admin. Roles are read from the database, never the client. */
export function assertAdmin(user: SessionUser | null): SessionUser {
  const active = assertActiveUser(user);
  if (active.role !== "admin") throw new ApiError("forbidden");
  return active;
}

/** Publishing and starting the free trial require a confirmed email (PRODUCT.md §2). */
export function assertEmailVerified(user: SessionUser): SessionUser {
  if (!user.emailVerified) throw new ApiError("forbidden", { reason: "email_not_verified" });
  return user;
}
