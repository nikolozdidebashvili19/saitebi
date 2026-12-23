/**
 * Builds all indexes, creates the default platform settings row if missing,
 * and upserts the built-in templates.
 * Safe to run repeatedly. Usage: `npm run db:setup` (reads .env.local).
 */
import mongoose from "mongoose";
import { AdminAction } from "../src/models/admin-action";
import { AiUsage } from "../src/models/ai-usage";
import { Booking } from "../src/models/booking";
import { HitCounter } from "../src/models/hit-counter";
import { Media } from "../src/models/media";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "../src/models/platform-settings";
import { PublishedSite } from "../src/models/published-site";
import { SiteMessage } from "../src/models/site-message";
import { Subscription } from "../src/models/subscription";
import { Template } from "../src/models/template";
import { UsedTrial } from "../src/models/used-trial";
import { User } from "../src/models/user";
import { Website } from "../src/models/website";
import { WebsiteVersion } from "../src/models/website-version";
import { seedTemplates } from "../src/server/template-seed";

const ALL_MODELS = [User, Website, Template, Subscription, AiUsage, WebsiteVersion, Media, PlatformSettings, PublishedSite, SiteMessage, Booking, AdminAction, HitCounter, UsedTrial];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set (expected in .env.local)");

  await mongoose.connect(uri, { autoIndex: false });

  for (const model of ALL_MODELS) {
    const dropped = await model.syncIndexes();
    console.log(`indexes ok: ${model.modelName}${dropped.length ? ` (dropped ${dropped.join(", ")})` : ""}`);
  }

  // Collections owned by Better Auth (src/server/auth.ts, `usePlural: true`).
  const db = mongoose.connection.db!;
  await db.collection("sessions").createIndexes([
    { key: { token: 1 }, unique: true },
    { key: { userId: 1 } },
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
  ]);
  await db.collection("accounts").createIndexes([
    { key: { userId: 1 } },
    { key: { providerId: 1, accountId: 1 } },
  ]);
  await db.collection("verifications").createIndexes([
    { key: { identifier: 1 } },
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
  ]);
  await db.collection("rateLimits").createIndexes([{ key: { key: 1 }, unique: true }]);
  console.log("indexes ok: auth collections");

  const result = await PlatformSettings.updateOne(
    { key: "global" },
    { $setOnInsert: { key: "global", ...DEFAULT_PLATFORM_SETTINGS } },
    { upsert: true },
  );
  console.log(result.upsertedCount ? "platform settings created" : "platform settings already present");

  const templates = await seedTemplates();
  console.log(`templates: ${templates.created} created, ${templates.updated} updated, ${templates.retired} retired`);

  await mongoose.disconnect();
}

main().catch(async (error: unknown) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
