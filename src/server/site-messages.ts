import "server-only";
import { createHash } from "node:crypto";
import { Types, type Model } from "mongoose";
import { getServerEnv } from "@/lib/env";
import { siteMessageSchema } from "@/lib/validation/site-message";
import { SiteMessage, type SiteMessageDoc } from "@/models/site-message";
import { User } from "@/models/user";
import { Website } from "@/models/website";
import { pageOf, type Page } from "@/server/admin/list";
import { ApiError, parseWith } from "@/server/api";
import { getMailer, type Mailer } from "@/server/email/mailer";
import { siteMessageEmail } from "@/server/email/templates";
import { isOnline } from "@/server/published-site";
import { getOwnedWebsite, toObjectId } from "@/server/websites";

/** Submissions faster than this are treated as bots. */
const MIN_FILL_MS = 2000;
const PER_SENDER_PER_HOUR = 5;
const PER_SITE_PER_DAY = 100;
const HOUR_MS = 60 * 60 * 1000;

/** First address in X-Forwarded-For (set by the hosting proxy), else X-Real-IP. */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip")?.trim() || "unknown";
}

export function hashIp(ip: string): string {
  // Salted so stored hashes cannot be reversed by hashing every IPv4 address.
  const salt = getServerEnv().BETTER_AUTH_SECRET ?? "dev-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

/** Whether a submission shows signs of a bot: a filled hidden field or an impossibly fast answer. */
export function isAutomated(data: { company?: string; elapsedMs?: number }): boolean {
  return Boolean(data.company) || (data.elapsedMs !== undefined && data.elapsedMs < MIN_FILL_MS);
}

/** Throws when a sender, or everyone together, has sent a website too much lately. */
export async function assertWithinLimits<T>(sent: Model<T>, websiteId: Types.ObjectId, ipHash: string): Promise<void> {
  const [fromSender, toSite] = await Promise.all([
    sent.countDocuments({ ipHash, websiteId, createdAt: { $gt: new Date(Date.now() - HOUR_MS) } }),
    // Entries without a sender were added by the owner.
    sent.countDocuments({ ipHash: { $exists: true }, websiteId, createdAt: { $gt: new Date(Date.now() - 24 * HOUR_MS) } }),
  ]);
  if (fromSender >= PER_SENDER_PER_HOUR || toSite >= PER_SITE_PER_DAY) throw new ApiError("rate_limited");
}

/**
 * Accepts a form submission from a published site: validates it, drops spam
 * silently, rate-limits, stores it and emails the owner. Returns "dropped"
 * for spam so the caller can answer bots exactly like real visitors.
 */
export async function receiveSiteMessage(
  websiteId: string,
  input: unknown,
  ip: string,
  mailer: Mailer = getMailer(),
): Promise<"stored" | "dropped"> {
  if (!Types.ObjectId.isValid(websiteId)) throw new ApiError("not_found");
  const site = await Website.findById(websiteId, { userId: 1, businessName: 1, deployment: 1 }).lean();
  if (!site || !(await isOnline(site))) throw new ApiError("not_found");

  const data = parseWith(siteMessageSchema, input);
  if (isAutomated(data)) return "dropped";

  const ipHash = hashIp(ip);
  await assertWithinLimits(SiteMessage, site._id, ipHash);

  // Only the visitor's answers are stored; the spam-check fields are not.
  const fields = {
    name: data.name,
    phone: data.phone,
    email: data.email,
    message: data.message,
    date: data.date,
    time: data.time,
    guests: data.guests,
    service: data.service,
  };
  await SiteMessage.create({ websiteId: site._id, kind: data.kind, ipHash, ...fields });

  // The message is saved either way; a failed email must not lose it or fail the visitor.
  const owner = await User.findById(site.userId, { email: 1, name: 1, locale: 1 }).lean();
  if (owner) {
    const dashboardUrl = `${getServerEnv().BETTER_AUTH_URL}/dashboard/messages`;
    await mailer
      .send(siteMessageEmail(owner, { siteName: site.businessName, kind: data.kind, fields, dashboardUrl }))
      .catch((error: unknown) => console.error(`Could not email the owner of website ${websiteId}`, error));
  }
  return "stored";
}

// ------------------------------------------------------------------ owner

export interface InboxMessage {
  id: string;
  websiteId: string;
  siteName: string;
  kind: SiteMessageDoc["kind"];
  name: string;
  phone: string | null;
  email: string | null;
  message: string | null;
  date: string | null;
  time: string | null;
  guests: number | null;
  service: string | null;
  sentAt: string;
  read: boolean;
}

async function siteNames(userId: string): Promise<Map<string, string>> {
  const sites = await Website.find({ userId: toObjectId(userId) }, { businessName: 1 }).lean();
  return new Map(sites.map((s) => [String(s._id), s.businessName]));
}

const ofSites = (names: Map<string, string>) => ({ websiteId: { $in: [...names.keys()].map(toObjectId) } });

/** One page of the messages sent to any of the owner's websites, newest first. */
export async function listOwnerMessages(userId: string, page: number): Promise<Page<InboxMessage>> {
  const names = await siteNames(userId);
  const { docs, info } = await pageOf(SiteMessage, ofSites(names), page);
  return {
    ...info,
    rows: docs.map((m) => ({
      id: String(m._id),
      websiteId: String(m.websiteId),
      siteName: names.get(String(m.websiteId)) ?? "",
      kind: m.kind,
      name: m.name,
      phone: m.phone ?? null,
      email: m.email ?? null,
      message: m.message ?? null,
      date: m.date ?? null,
      time: m.time ?? null,
      guests: m.guests ?? null,
      service: m.service ?? null,
      sentAt: m.createdAt.toISOString(),
      read: Boolean(m.readAt),
    })),
  };
}

export async function countNewMessages(userId: string): Promise<number> {
  return SiteMessage.countDocuments({ ...ofSites(await siteNames(userId)), readAt: null });
}

export async function setMessageRead(userId: string, websiteId: string, messageId: string, read: boolean): Promise<void> {
  const site = await getOwnedWebsite(userId, websiteId);
  const result = await SiteMessage.updateOne({ _id: toObjectId(messageId), websiteId: site._id }, { $set: { readAt: read ? new Date() : null } });
  if (result.matchedCount === 0) throw new ApiError("not_found");
}
