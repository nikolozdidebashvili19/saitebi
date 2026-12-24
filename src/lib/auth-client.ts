import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { Auth } from "@/server/auth";
import type { Messages } from "@/i18n/types";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<Auth>()],
});

/** Maps a Better Auth error to a translated message. Unknown errors get a generic message. */
export function authErrorMessage(
  error: { code?: string; status?: number } | null | undefined,
  t: Messages["authErrors"],
): string {
  if (!error) return t.generic;
  if (error.status === 429) return t.rateLimited;
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return t.invalidCredentials;
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return t.emailTaken;
    case "PASSWORD_TOO_SHORT":
      return t.passwordTooShort;
    case "PASSWORD_TOO_LONG":
      return t.passwordTooLong;
    case "INVALID_EMAIL":
      return t.invalidEmail;
    case "ACCOUNT_SUSPENDED":
      return t.suspended;
    case "EMAIL_NOT_SENT":
      return t.emailNotSent;
    default:
      return t.generic;
  }
}
