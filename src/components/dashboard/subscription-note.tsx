import { Highlight } from "@/components/landing/highlight";
import { format } from "@/i18n/format";
import type { Locale, Messages } from "@/i18n/types";
import { formatDate, untilDate } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import type { WebsiteSummary } from "@/server/website-dto";

/** What the owner pays and until when: "Free month until 12 January. Then 50 ₾ a month." */
export function SubscriptionNote({
  subscription,
  locale,
  t,
}: {
  subscription: WebsiteSummary["subscription"];
  locale: Locale;
  t: Messages;
}) {
  const td = t.dashboard;
  if (!subscription) return td.noSubscription;
  const { status, trialEnd, currentPeriodEnd, cancelAtPeriodEnd, graceUntil } = subscription;
  if (status === "trialing" && trialEnd) {
    return (
      <>
        <Highlight>{format(td.freeUntil, { date: untilDate(trialEnd, t) })}</Highlight> {cancelAtPeriodEnd
          ? t.billing.canceledNote
          : format(td.thenPrice, { price: formatPrice(subscription.priceMinor, subscription.currency, locale) })}
      </>
    );
  }
  if (status === "past_due") return graceUntil ? format(t.billing.graceNote, { date: untilDate(graceUntil, t) }) : t.billing.unpaidNote;
  if (currentPeriodEnd && status === "active") {
    const date = formatDate(currentPeriodEnd, locale);
    return cancelAtPeriodEnd ? `${format(td.endsOn, { date })}. ${t.billing.canceledNote}` : format(td.renews, { date });
  }
  return t.subscriptionStatus[status];
}
