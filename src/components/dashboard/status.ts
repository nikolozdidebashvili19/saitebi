import type { BadgeTone } from "@/components/ui/badge";
import type { DeploymentStatus, SubscriptionStatus, WebsiteStatus } from "@/lib/domain";

export const DEPLOYMENT_TONE: Record<DeploymentStatus, BadgeTone> = {
  unpublished: "neutral",
  publishing: "accent",
  published: "success",
  failed: "danger",
  suspended: "danger",
};

export const SUBSCRIPTION_TONE: Record<SubscriptionStatus, BadgeTone> = {
  incomplete: "warning",
  trialing: "accent",
  active: "success",
  past_due: "danger",
  canceled: "neutral",
  expired: "neutral",
};

export const WEBSITE_TONE: Record<WebsiteStatus, BadgeTone> = {
  draft: "neutral",
  generating: "accent",
  ready: "success",
  generation_failed: "danger",
};
