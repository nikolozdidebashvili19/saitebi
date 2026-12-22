# 18 — Online booking

Customers of salons, barbershops, clinics and similar businesses pick a service, a day and a free time on the published website, and the visit is booked at once. Requested by the owner ahead of Phase 2 (PRODUCT.md, "Full appointment booking system"). Table reservations stay a request form.

## Tasks
- [x] Free times (`src/lib/booking.ts`): opening hours, service length (60 minutes when not entered), days off, existing bookings, 30 days ahead, at least one hour's notice. Georgian time.
- [x] No double booking: a unique index on `Booking` (`src/models/booking.ts`) decides, also when requests arrive together. Owners set how many customers they take at once.
- [x] Public endpoint `/api/sites/[id]/bookings`: online sites only, same spam checks and rate limits as the contact form. Services and hours come from the published copy.
- [x] Booking form on the site (`src/site/booking-form.tsx`). Without opening hours the old request form is shown.
- [x] Owner page `/dashboard/sites/[id]/bookings`: upcoming visits, add, cancel, days off, email for each new booking.
- [x] Choosing a specialist: when the site has a team section, customers pick a person (or anyone) for the service. The owner sets who does what on the bookings page; each person takes one customer at a time. Describing what each person does is required.
- [ ] Production: run `npm run db:setup` so the unique index exists before the feature goes live.

## Not included
- Telling the customer about a cancellation (they leave only a phone number), reminders, different hours or days off for each specialist, moving a booking, past visits.
