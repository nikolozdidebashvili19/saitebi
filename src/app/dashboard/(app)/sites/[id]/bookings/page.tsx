import Link from "next/link";
import { notFound } from "next/navigation";
import { AddBooking } from "@/components/dashboard/add-booking";
import { BookingList } from "@/components/dashboard/booking-list";
import { BookingSettingsForm } from "@/components/dashboard/booking-settings";
import { BackLink } from "@/components/ui/back-link";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/state";
import { getMessages } from "@/i18n/server";
import { georgianNow } from "@/lib/booking";
import { stepHref } from "@/lib/wizard";
import { ApiError } from "@/server/api";
import { getBookingsOverview } from "@/server/bookings";
import { requireUserPage } from "@/server/session";

export default async function BookingsPage({ params }: PageProps<"/dashboard/sites/[id]/bookings">) {
  const { id } = await params;
  const user = await requireUserPage(`/dashboard/sites/${id}/bookings`);
  const [{ t }, overview] = await Promise.all([
    getMessages(),
    getBookingsOverview(user.id, id).catch((error: unknown) => {
      if (error instanceof ApiError && error.code === "not_found") notFound();
      throw error;
    }),
  ]);
  const tb = t.bookings;
  const notice = {
    published: { title: tb.notPublishedTitle, text: tb.notPublishedText, action: tb.notPublishedAction, href: `/dashboard/sites/${id}#publishing` },
    hours: { title: tb.noHoursTitle, text: tb.noHoursText, action: tb.noHoursAction, href: stepHref(id, "info") },
  };
  const missing = overview.missing && notice[overview.missing];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <BackLink href={`/dashboard/sites/${id}`}>{overview.businessName}</BackLink>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-[32px]">{tb.title}</h1>
          {overview.canAdd && <AddBooking websiteId={id} services={overview.services} staff={overview.staff} t={t} />}
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-8">
          {missing && (
            <EmptyState
              icon="calendar"
              title={missing.title}
              description={missing.text}
              action={
                <Link href={missing.href} className={buttonClasses("primary", "md")}>
                  {missing.action}
                </Link>
              }
            />
          )}
          {overview.bookings.length > 0 ? (
            <BookingList websiteId={id} bookings={overview.bookings} t={t} />
          ) : (
            !missing && <EmptyState icon="calendar" title={tb.emptyTitle} description={tb.emptyText} />
          )}
        </div>
        <Card className="p-6">
          <h2 className="mb-5 font-semibold">{tb.settingsTitle}</h2>
          <BookingSettingsForm websiteId={id} settings={overview.settings} services={overview.services} staff={overview.staff} today={georgianNow().date} t={t} />
        </Card>
      </div>
    </div>
  );
}
