import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { SITE_LOCALES, USER_ROLES, USER_STATUSES } from "@/lib/domain";

/**
 * Read/admin view of the `users` collection. Accounts are created and
 * authenticated by Better Auth (src/server/auth.ts), which owns the
 * `name`, `email`, `emailVerified`, `image` fields. Passwords live in the
 * `accounts` collection and are never read here.
 */
const userSchema = new Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
    emailVerified: { type: Boolean, default: false },
    image: { type: String, maxlength: 2048 },
    role: { type: String, enum: USER_ROLES, default: "user", required: true },
    status: { type: String, enum: USER_STATUSES, default: "active", required: true },
    locale: { type: String, enum: SITE_LOCALES, default: "ka" },
    /** Set when this account starts its one free trial. */
    trialUsedAt: { type: Date, default: null },
    /** The provider subscription that used the trial. */
    trialSubscriptionId: { type: String, maxlength: 200 },
  },
  { timestamps: true, collection: "users" },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ createdAt: -1 });

export type UserDoc = InferSchemaType<typeof userSchema>;

export const User: Model<UserDoc> = models.User ?? model("User", userSchema);
