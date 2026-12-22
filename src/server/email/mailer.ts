import "server-only";
import { Resend } from "resend";
import { getServerEnv } from "@/lib/env";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface Mailer {
  send(message: EmailMessage): Promise<void>;
}

class ResendMailer implements Mailer {
  private readonly client: Resend;

  constructor(
    apiKey: string,
    private readonly from: string,
  ) {
    this.client = new Resend(apiKey);
  }

  async send(message: EmailMessage): Promise<void> {
    const { error } = await this.client.emails.send({ from: this.from, ...message });
    if (error) throw new Error(`Resend failed to send email: ${error.name}: ${error.message}`);
  }
}

/** Development only: prints the email so links can be followed without a Resend account. */
class ConsoleMailer implements Mailer {
  async send(message: EmailMessage): Promise<void> {
    console.info(`\n[email] to=${message.to} subject="${message.subject}"\n${message.text}\n`);
  }
}

let mailer: Mailer | undefined;

export function getMailer(): Mailer {
  if (mailer) return mailer;
  const env = getServerEnv();
  if (env.RESEND_API_KEY && env.EMAIL_FROM) {
    mailer = new ResendMailer(env.RESEND_API_KEY, env.EMAIL_FROM);
  } else if (process.env.NODE_ENV === "production") {
    throw new Error("RESEND_API_KEY and EMAIL_FROM must be set in production");
  } else {
    mailer = new ConsoleMailer();
  }
  return mailer;
}
