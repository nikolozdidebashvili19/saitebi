/**
 * Gives an existing account admin rights; needed once, for the first admin.
 * Usage: `npm run admin:grant -- owner@example.com` (reads .env.local).
 */
import mongoose from "mongoose";
import { AdminAction } from "../src/models/admin-action";
import { User } from "../src/models/user";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set (expected in .env.local)");
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Usage: npm run admin:grant -- owner@example.com");

  await mongoose.connect(uri, { autoIndex: false });
  const user = await User.findOne({ email }).lean();
  if (!user) throw new Error(`No account with the address ${email}. Register it in the app first.`);
  if (!user.emailVerified) throw new Error(`${email} has not confirmed the address yet.`);
  if (user.role === "admin") {
    console.log(`${email} is already an admin`);
  } else {
    await AdminAction.create({ action: "admin_granted", targetId: user._id, targetLabel: email });
    await User.updateOne({ _id: user._id }, { $set: { role: "admin" } });
    console.log(`${email} is now an admin`);
  }
  await mongoose.disconnect();
}

main().catch(async (error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  await mongoose.disconnect();
  process.exit(1);
});
