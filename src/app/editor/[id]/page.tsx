import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EditorApp } from "@/components/editor/editor-app";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/server";
import { formatDateTime, untilDate } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import { availableFeatures } from "@/lib/site/catalog";
import { websiteContentSchema } from "@/lib/site/content-schema";
import { ApiError } from "@/server/api";
import { trialDaysFor } from "@/server/billing/billing";
import { listMedia } from "@/server/media";
import { requireUserPage } from "@/server/session";
import { getPlatformSettings } from "@/server/settings";
import { siteLanguages } from "@/server/site-render";
import { addressSuffix } from "@/server/site-url";
import { toWebsiteDetail } from "@/server/website-dto";
import { getOwnedWebsite } from "@/server/websites";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getMessages();
  return { title: t.editor.title, robots: { index: false, follow: false } };
}

export default async function EditorPage({ params }: PageProps<"/editor/[id]">) {
  const { id } = await params;
  const user = await requireUserPage(`/editor/${id}`);
  const site = await getOwnedWebsite(user.id, id).catch((error: unknown) => {
    if (error instanceof ApiError && error.code === "not_found") notFound();
    throw error;
  });
  // Nothing to edit until the site has been generated.
  if (!site.content || site.status === "generating") redirect(`/dashboard/sites/${id}/generation`);

  const parsed = websiteContentSchema.safeParse(site.content);
  if (!parsed.success) {
    console.error(`Website ${id} has invalid content; editor not opened`, parsed.error.issues.slice(0, 5));
    throw new Error("invalid content");
  }
  const [media, { publishing, url, subscription }, { t, locale }, settings, trialDays] = await Promise.all([
    listMedia(user.id, id),
    toWebsiteDetail(site),
    getMessages(),
    getPlatformSettings(),
    trialDaysFor(user.id),
  ]);

  return (
    <EditorApp
      websiteId={id}
      businessName={site.businessName}
      initialContent={parsed.data}
      initialRevision={site.contentRevision ?? 0}
      languages={siteLanguages(site)}
      media={media}
      publish={{
        publishing,
        url,
        addressSuffix: addressSuffix(),
        emailVerified: user.emailVerified,
        offer: {
          price: formatPrice(settings.subscriptionPriceMinor, settings.currency, locale),
          trialDays,
          unpaid: subscription?.status === "past_due",
        },
        publishedOn: publishing.publishedAt && formatDateTime(publishing.publishedAt, locale),
      }}
      freeUntil={
        subscription?.status === "trialing" && subscription.trialEnd
          ? format(t.dashboard.freeUntil, { date: untilDate(subscription.trialEnd, t) })
          : null
      }
      booking={availableFeatures(site.businessType).includes("table_reservations") ? "table" : "appointment"}
      uiLocale={locale}
      t={t}
    />
  );
}
