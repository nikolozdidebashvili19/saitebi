import "server-only";
import { z } from "zod";

const optional = z.string().min(1).optional();

const serverEnvSchema = z.object({
  MONGODB_URI: optional,
  /** Public base URL of the app, e.g. https://app.saiti.ge. Used in auth emails and callbacks. */
  BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  RESEND_API_KEY: optional,
  /** Verified Resend sender, e.g. "Saiti <no-reply@saiti.ge>". */
  EMAIL_FROM: optional,
  /** Receives alerts about problems that need a person (src/server/alerts.ts). No alerts when unset. */
  ALERT_EMAIL: z.email().optional(),
  /** Shown publicly to owners who cannot log in. No support contact is shown when unset. */
  SUPPORT_EMAIL: z.email().optional(),
  /** Cloudflare R2 (S3-compatible) image storage. In development, files go to public/dev-uploads when unset. */
  R2_ACCOUNT_ID: optional,
  R2_ACCESS_KEY_ID: optional,
  R2_SECRET_ACCESS_KEY: optional,
  R2_BUCKET: optional,
  /** Public base URL of the bucket, e.g. https://media.saiti.ge (a custom domain, not r2.dev). */
  R2_PUBLIC_URL: z.url().optional(),
  ANTHROPIC_API_KEY: optional,
  /** Dodo Payments: subscriptions cannot be bought while these are unset. */
  DODO_PAYMENTS_ENVIRONMENT: z.enum(["test_mode", "live_mode"]).default("test_mode"),
  DODO_PAYMENTS_API_KEY: optional,
  DODO_PAYMENTS_WEBHOOK_KEY: optional,
  DODO_PAYMENTS_PRODUCT_ID: optional,
  /** Shared with the scheduler that calls /api/cron/billing. */
  CRON_SECRET: z.string().min(16).optional(),
  PLATFORM_ROOT_DOMAIN: z.string().min(1).default("localhost:3000"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | undefined;

/** Validated server-only environment. Never import from client components. */
export function getServerEnv(): ServerEnv {
  // A line left blank in .env.local ("KEY=") means the variable is not set.
  cached ??= serverEnvSchema.parse(Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== "")));
  return cached;
}

/** Returns a required variable or throws a clear error for the missing name. */
export function requireEnv<K extends keyof ServerEnv>(key: K): NonNullable<ServerEnv[K]> {
  const value = getServerEnv()[key];
  if (value === undefined || value === null) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value as NonNullable<ServerEnv[K]>;
}
