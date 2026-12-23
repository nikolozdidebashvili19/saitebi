/**
 * Domain constants shared by the database layer, validation and UI.
 * Labels live in the translation files, keyed by these values.
 */

export const BUSINESS_TYPES = [
  "beauty_salon",
  "barbershop",
  "gym",
  "restaurant",
  "cafe",
  "hotel",
  "dental_clinic",
  "car_service",
  "photography",
  "other",
] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

/** Optional website features. Which ones a category offers is decided in the template system. */
export const FEATURES = [
  "about",
  "contact",
  "map",
  "gallery",
  "reviews",
  "faq",
  "social_links",
  "services",
  "products",
  "pricing",
  "offers",
  "team",
  "appointment_requests",
  "table_reservations",
  "contact_form",
  "whatsapp_button",
  "call_button",
  "menu",
  "memberships",
  "training_programs",
  "class_schedule",
] as const;
export type Feature = (typeof FEATURES)[number];

export const SITE_LOCALES = ["ka", "en"] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

export const USER_ROLES = ["user", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["active", "suspended"] as const;

/** Lifecycle of a website's content, independent of publishing. */
export const WEBSITE_STATUSES = ["draft", "generating", "ready", "generation_failed"] as const;
export type WebsiteStatus = (typeof WEBSITE_STATUSES)[number];

export const DEPLOYMENT_STATUSES = [
  "unpublished",
  "publishing",
  "published",
  "failed",
  "suspended",
] as const;
export type DeploymentStatus = (typeof DEPLOYMENT_STATUSES)[number];

export const SUBSCRIPTION_STATUSES = [
  "incomplete",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "expired",
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

/** Statuses that occupy a website's single subscription slot. */
export const LIVE_SUBSCRIPTION_STATUSES: readonly SubscriptionStatus[] = [
  "incomplete",
  "trialing",
  "active",
  "past_due",
];

export const AI_OPERATIONS = ["generation", "edit", "major_edit"] as const;
export type AiOperation = (typeof AI_OPERATIONS)[number];

export const AI_USAGE_STATUSES = ["reserved", "succeeded", "failed"] as const;

export const ADMIN_ACTIONS = [
  "user_suspended",
  "user_restored",
  "user_email_changed",
  "admin_granted",
  "admin_revoked",
  "website_suspended",
  "website_restored",
  "website_unpublished",
  "template_enabled",
  "template_disabled",
  "settings_changed",
] as const;
export type AdminActionType = (typeof ADMIN_ACTIONS)[number];

export const MEDIA_ROLES = [
  "logo",
  "cover",
  "interior",
  "product",
  "team",
  "gallery",
  "other",
] as const;
export type MediaRole = (typeof MEDIA_ROLES)[number];

export const VERSION_SOURCES = ["generation", "ai_edit", "manual", "restore"] as const;
export type VersionSource = (typeof VERSION_SOURCES)[number];
