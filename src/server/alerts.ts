import "server-only";
import { getServerEnv } from "@/lib/env";
import { connectDb } from "@/server/db";
import { getMailer, type Mailer } from "@/server/email/mailer";
import { escapeHtml } from "@/server/email/templates";
import { countHit } from "@/server/hit-counter";

const HOUR_MS = 60 * 60 * 1000;
const lastSent = new Map<string, number>();

/**
 * Emails the platform's operator (ALERT_EMAIL) about a problem that needs a
 * person, at most once an hour per `key`. Does nothing when no address is set.
 * Never throws: reporting a problem must not cause another. The text is for
 * the operator and matches the server log, so it is not translated.
 */
export async function alertOperator(key: string, message: string, error?: unknown, mailer?: Mailer): Promise<void> {
  try {
    const to = getServerEnv().ALERT_EMAIL;
    if (!to || Date.now() - (lastSent.get(key) ?? 0) < HOUR_MS) return;
    lastSent.set(key, Date.now());
    // Other servers may have reported it already. If the database is what broke, report it anyway.
    const first = await connectDb()
      .then(() => countHit(`alert:${key}`, HOUR_MS))
      .then((count) => count === 1, () => true);
    if (!first) return;

    const cause = error instanceof Error ? `${error.name}: ${error.message}` : error === undefined ? "" : String(error);
    const text = [message, cause, "Details are in the server log. The same problem is reported at most once an hour."].filter(Boolean).join("\n\n");
    await (mailer ?? getMailer()).send({
      to,
      subject: `[Saiti] ${message}`.slice(0, 150),
      text,
      html: `<pre style="font:14px/1.6 sans-serif;white-space:pre-wrap">${escapeHtml(text)}</pre>`,
    });
  } catch (failure) {
    console.error("Could not send an alert", failure);
  }
}
