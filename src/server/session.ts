import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { USER_ROLES, type UserRole } from "@/lib/domain";
import { ApiError } from "@/server/api";
import { assertActiveUser, assertAdmin, type SessionUser } from "@/server/access";
import { getAuth } from "@/server/auth";
import { connectDb } from "@/server/db";

/**
 * Reads the session from the request cookies. Always checks the database, so
 * suspensions apply at once; a layout and its page share one check per request.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { user } = session;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    role: USER_ROLES.includes(user.role as UserRole) ? (user.role as UserRole) : "user",
    status: user.status === "suspended" ? "suspended" : "active",
    locale: user.locale ?? "ka",
  };
});

/** For API routes: the active user, or an `unauthorized`/`forbidden` ApiError. Also connects the DB. */
export async function requireUser(): Promise<SessionUser> {
  const user = assertActiveUser(await getSessionUser());
  await connectDb();
  return user;
}

/** For admin API routes. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = assertAdmin(await getSessionUser());
  await connectDb();
  return user;
}

/** For pages: redirects to login (keeping the target) when signed out or suspended. */
export async function requireUserPage(currentPath: string): Promise<SessionUser> {
  try {
    return await requireUser();
  } catch (error) {
    if (error instanceof ApiError) redirect(`/login?next=${encodeURIComponent(currentPath)}`);
    throw error;
  }
}

/** For admin pages: non-admins get a 404 so the admin area is not advertised. */
export async function requireAdminPage(currentPath: string): Promise<SessionUser> {
  const user = await requireUserPage(currentPath);
  if (user.role !== "admin") notFound();
  return user;
}
