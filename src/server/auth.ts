import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { ObjectId, type Db, type MongoClient } from "mongodb";
import { getServerEnv, requireEnv } from "@/lib/env";
import { SITE_LOCALES } from "@/lib/domain";
import { deleteAccountData, deletionBlocker, earlierTrial } from "@/server/account-deletion";
import { connectDb, getMongoClient } from "@/server/db";
import { getMailer, type EmailMessage, type Mailer } from "@/server/email/mailer";
import { deleteAccountEmail, passwordChangedEmail, passwordResetEmail, verificationEmail } from "@/server/email/templates";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/** Error code returned to the client when a suspended account tries to sign in. */
export const ACCOUNT_SUSPENDED = "ACCOUNT_SUSPENDED";

/** Error code returned when the email a request exists for could not be sent. */
export const EMAIL_NOT_SENT = "EMAIL_NOT_SENT";

/**
 * Better Auth logs a failed email and still answers "sent". This lets
 * `EMAIL_NOT_SENT` through to the person waiting for the email. Any other
 * failure is only logged as before: a verification email that fails must not
 * make a finished sign-up look failed.
 */
const reportUnsentEmail = {
  id: "report-unsent-email",
  init: () => ({
    context: {
      runInBackgroundOrAwait: async (task: Promise<unknown> | void) => {
        try {
          await task;
        } catch (error) {
          if (error instanceof APIError && error.body?.code === EMAIL_NOT_SENT) throw error;
          console.error("[auth] background task failed", error);
        }
      },
    },
  }),
} satisfies BetterAuthPlugin;

export interface AuthDeps {
  db: Db;
  client?: MongoClient;
  /** Multi-document transactions; requires a replica set (Atlas has one). */
  transaction: boolean;
  mailer: Mailer;
  /** Makes the Mongoose models usable; tests connect them on their own. */
  connect?: () => Promise<unknown>;
  baseURL: string;
  secret: string;
  google?: { clientId: string; clientSecret: string };
  rateLimit?: boolean;
  /** Lets server actions set auth cookies. Off in tests, which run outside a Next.js request. */
  nextCookies?: boolean;
}

function normalizeLocale(value: unknown): string {
  return SITE_LOCALES.includes(value as (typeof SITE_LOCALES)[number]) ? String(value) : "ka";
}

export function createAuth(deps: AuthDeps) {
  const users = deps.db.collection("users");
  const sendOrReport = async (message: EmailMessage) => {
    try {
      await deps.mailer.send(message);
    } catch (error) {
      console.error("[auth] email failed", error);
      throw new APIError("BAD_GATEWAY", { message: "Email could not be sent", code: EMAIL_NOT_SENT });
    }
  };

  return betterAuth({
    appName: "Saiti",
    baseURL: deps.baseURL,
    secret: deps.secret,
    database: mongodbAdapter(deps.db, {
      client: deps.client,
      usePlural: true,
      transaction: deps.transaction,
    }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      // PRODUCT.md: after registration the owner lands on the dashboard.
      // Publishing and the free trial require a verified email instead.
      autoSignIn: true,
      requireEmailVerification: false,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendOrReport(passwordResetEmail(user as RecipientUser, url));
      },
      onPasswordReset: async ({ user }) => {
        // Links from earlier requests would otherwise keep working for the rest of their hour.
        await deps.db.collection("verifications").deleteMany({ identifier: /^reset-password:/, value: user.id });
        const url = new URL("/forgot-password", deps.baseURL).href;
        // The new password is already saved, so a failed notice must not make the reset look failed.
        await deps.mailer
          .send(passwordChangedEmail(user as RecipientUser, url))
          .catch((error: unknown) => console.error("[auth] password-changed email failed", error));
      },
    },

    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: 60 * 60 * 24,
      sendVerificationEmail: async ({ user, url }) => {
        await deps.mailer.send(verificationEmail(user as RecipientUser, url));
      },
    },

    socialProviders: deps.google
      ? { google: { ...deps.google, prompt: "select_account" } }
      : undefined,

    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "user", input: false },
        status: { type: "string", required: false, defaultValue: "active", input: false },
        locale: { type: "string", required: false, defaultValue: "ka", input: true },
        trialUsedAt: { type: "date", required: false, input: false },
      },
      deleteUser: {
        enabled: true,
        deleteTokenExpiresIn: 60 * 60,
        // Works for Google accounts too, which have no password to ask for.
        sendDeleteAccountVerification: async ({ user, token }) => {
          const url = new URL("/dashboard/account/delete", deps.baseURL);
          url.searchParams.set("token", token);
          await sendOrReport(deleteAccountEmail(user as RecipientUser, url.href));
        },
        beforeDelete: async (user) => {
          await deps.connect?.();
          const code = await deletionBlocker(user.id);
          if (code) throw new APIError("FORBIDDEN", { message: "Account cannot be deleted", code });
          await deleteAccountData(user.id, deps.secret);
        },
      },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },

    rateLimit: {
      enabled: deps.rateLimit,
      // Memory storage does not work across serverless instances.
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 3 },
        "/request-password-reset": { window: 300, max: 3 },
        "/send-verification-email": { window: 300, max: 3 },
        "/delete-user": { window: 300, max: 5 },
      },
    },

    databaseHooks: {
      user: {
        create: {
          // Never trust client-supplied privileges, whatever the field config says.
          before: async (user) => {
            await deps.connect?.();
            const trialUsedAt = await earlierTrial(user.email, deps.secret);
            return {
              data: { ...user, role: "user", status: "active", locale: normalizeLocale(user.locale), ...(trialUsedAt && { trialUsedAt }) },
            };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const userId = String(session.userId);
            if (!ObjectId.isValid(userId)) return false;
            const user = await users.findOne(
              { _id: new ObjectId(userId) },
              { projection: { status: 1 } },
            );
            if (user?.status === "suspended") {
              throw new APIError("FORBIDDEN", { message: "Account suspended", code: ACCOUNT_SUSPENDED });
            }
          },
        },
      },
    },

    plugins: [reportUnsentEmail, ...(deps.nextCookies === false ? [] : [nextCookies()])],
  });
}

type RecipientUser = { email: string; name?: string | null; locale?: string | null };

export type Auth = ReturnType<typeof createAuth>;

const globalAuth = globalThis as unknown as { __auth?: Auth };

/** The app's auth instance, created on first use so builds do not need secrets. */
export function getAuth(): Auth {
  if (globalAuth.__auth) return globalAuth.__auth;

  const env = getServerEnv();
  const client = getMongoClient();
  globalAuth.__auth = createAuth({
    db: client.db(),
    client,
    transaction: true,
    mailer: getMailer(),
    connect: connectDb,
    baseURL: env.BETTER_AUTH_URL,
    secret: requireEnv("BETTER_AUTH_SECRET"),
    google:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET }
        : undefined,
  });
  return globalAuth.__auth;
}

export function isGoogleEnabled(): boolean {
  const env = getServerEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}
