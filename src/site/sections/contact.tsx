import type { ReactNode } from "react";
import { hasOpeningHours } from "@/lib/booking";
import { cn } from "@/lib/cn";
import { isAllDay } from "@/lib/working-hours";
import { headline, phoneDigits, text, type RenderContext } from "../render-context";
import { BookingForm } from "../booking-form";
import { SiteForm } from "../site-form";
import { Container, Heading, Prose, SectionShell, SiteImg, type SectionProps as Props } from "../ui";

function bookableServices(ctx: RenderContext) {
  const items = ctx.content.sections.flatMap((s) => (s.type === "services" ? s.props.items : []));
  return items.map((i) => ({ id: i.id, name: text(ctx, i.name), durationMinutes: i.durationMinutes }));
}

function specialists(ctx: RenderContext) {
  const members = ctx.content.sections.flatMap((s) => (s.type === "team" ? s.props.members : []));
  return members.map((m) => ({
    id: m.id,
    name: text(ctx, m.name),
    role: text(ctx, m.role),
    bio: text(ctx, m.bio),
    photo: m.photo && ctx.media[m.photo.mediaId] && <SiteImg ctx={ctx} image={m.photo} sizes="48px" className="size-12 shrink-0 rounded-full object-cover" />,
  }));
}

export function Booking({ section, ctx }: Props<"booking">) {
  const p = section.props;
  const disabled = ctx.mode !== "published";
  const services = p.kind === "appointment" ? bookableServices(ctx) : [];
  // Free times come from the opening hours; without them visitors can only send a request.
  const online = p.kind === "appointment" && hasOpeningHours(ctx.info.workingHours);
  const form = online ? (
    <BookingForm
      websiteId={ctx.websiteId}
      disabled={disabled}
      services={services}
      staff={specialists(ctx)}
      hours={ctx.info.workingHours}
      phone={
        ctx.info.phone && (
          <a href={`tel:+${phoneDigits(ctx.info.phone)}`} className="s-underline font-medium whitespace-nowrap">
            {ctx.info.phone}
          </a>
        )
      }
      t={{ calendar: ctx.t.calendar, booking: ctx.t.site.booking, form: ctx.t.site.form }}
    />
  ) : (
    <SiteForm
      websiteId={ctx.websiteId}
      kind={p.kind}
      disabled={disabled}
      services={services.map((s) => s.name)}
      t={ctx.t.site.form}
    />
  );
  const instructions = text(ctx, p.instructions);

  return (
    <SectionShell
      id={section.id}
      ctx={ctx}
      heading={p.heading}
      intro={p.intro}
      tone="surface"
      layout={ctx.content.theme.headings === "band" ? "band" : section.variant === "split" ? "side" : "top"}
    >
      <div className="max-w-3xl">
        {instructions && <Prose value={instructions} className="mb-8 text-lg" />}
        {form}
      </div>
    </SectionShell>
  );
}

/** Opening hours, Monday first; days the owner did not set are left out. */
export function OpeningHours({ ctx, className }: { ctx: RenderContext; className?: string }) {
  const hours = [...(ctx.info.workingHours ?? [])].sort((a, b) => a.day - b.day);
  if (hours.length === 0) return null;
  return (
    <dl className={cn("grid grid-cols-[auto_1fr] gap-x-6 gap-y-1", className)}>
      {hours.map((h) => (
        <div key={h.day} className="contents">
          <dt>{ctx.t.calendar.weekdays[h.day]}</dt>
          <dd className="tabular-nums">{h.closed ? ctx.t.site.closed : isAllDay(h) ? ctx.t.site.allDay : `${h.open}–${h.close}`}</dd>
        </div>
      ))}
    </dl>
  );
}

export function SocialLinks({ ctx, className }: { ctx: RenderContext; className?: string }) {
  const links = ctx.info.socialLinks ?? [];
  if (links.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-2", className)}>
      {links.map((link) => (
        <li key={link.platform}>
          <a href={link.url} target="_blank" rel="noopener noreferrer" className="s-underline">
            {ctx.t.site.socials[link.platform]}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Contact({ section, ctx }: Props<"contact">) {
  const p = section.props;
  const show = p.show;
  const info = ctx.info;
  const ts = ctx.t.site;

  const rows: [string, ReactNode][] = [];
  if (show.phone && info.phone) {
    rows.push([
      ts.phone,
      <a key="phone" href={`tel:+${phoneDigits(info.phone)}`} className="s-underline s-heading text-[clamp(1.6rem,3vw,2.5rem)] whitespace-nowrap tabular-nums">
        {info.phone}
      </a>,
    ]);
  }
  if (show.address && info.address) rows.push([ts.address, info.address]);
  if (show.hours && (info.workingHours?.length ?? 0) > 0) rows.push([ts.openingHours, <OpeningHours key="hours" ctx={ctx} />]);
  if (show.email && info.email) {
    rows.push([
      ts.email,
      <a key="email" href={`mailto:${info.email}`} className="s-underline break-all">
        {info.email}
      </a>,
    ]);
  }
  if (show.socials && (info.socialLinks?.length ?? 0) > 0) rows.push([ts.followUs, <SocialLinks key="socials" ctx={ctx} />]);

  const details = (
    <dl className="s-border min-w-0 border-b">
      {rows.map(([label, value]) => (
        <div key={label} className="s-border grid gap-x-8 gap-y-1 border-t py-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline">
          <dt className="s-muted">{label}</dt>
          <dd className="text-lg">{value}</dd>
        </div>
      ))}
    </dl>
  );
  const form = show.form && <SiteForm websiteId={ctx.websiteId} kind="contact" disabled={ctx.mode !== "published"} services={[]} t={ts.form} />;

  // "Centered" keeps everything in one column; "split" sets the form beside the facts.
  return (
    <SectionShell id={section.id} ctx={ctx} heading={p.heading} intro={p.intro} layout={form && section.variant === "split" && ctx.content.theme.headings === "side" ? "top" : undefined}>
      <div className={cn("grid gap-x-16 gap-y-12", section.variant === "centered" ? "max-w-3xl" : form && "lg:grid-cols-2")}>
        {details}
        {form}
      </div>
    </SectionShell>
  );
}

export function MapSection({ section, ctx }: Props<"map">) {
  const { location, address } = ctx.info;
  const query = location ? `${location.lat},${location.lng}` : address;
  if (!query) return null;
  const q = encodeURIComponent(query);
  const frame = (
    <iframe
      title={text(ctx, section.props.heading) || ctx.t.site.address}
      src={`https://maps.google.com/maps?q=${q}&z=15&output=embed`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      className={cn("h-[26rem] w-full border-0", section.variant === "boxed" && "s-radius")}
    />
  );
  const link = (
    <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noopener noreferrer" className="s-underline mt-4 inline-block">
      {ctx.t.site.showOnMap}
    </a>
  );

  if (section.variant === "full_width") {
    return (
      <section id={section.id} data-node-id={section.id}>
        {frame}
        <Container className="pb-6">{link}</Container>
      </section>
    );
  }
  return (
    <SectionShell id={section.id} ctx={ctx} heading={section.props.heading} layout={ctx.content.theme.headings === "side" ? "top" : undefined}>
      {frame}
      {link}
    </SectionShell>
  );
}

export function Footer({ section, ctx }: Props<"footer">) {
  const tagline = text(ctx, section.props.tagline);
  const year = new Date().getFullYear();
  const info = ctx.info;

  const frame = { id: section.id, "data-node-id": section.id };
  const name = headline(ctx.content.theme, ctx.businessName);
  const rights = (
    <p className="text-sm">
      © {year} {ctx.businessName}. {ctx.t.site.rights}
    </p>
  );
  const reach = (
    <div className="flex flex-col items-start gap-2">
      {info.phone && (
        <a href={`tel:+${phoneDigits(info.phone)}`} className="s-underline font-semibold tabular-nums">
          {info.phone}
        </a>
      )}
      {info.email && (
        <a href={`mailto:${info.email}`} className="s-underline break-all">
          {info.email}
        </a>
      )}
      {info.address && <p>{info.address}</p>}
    </div>
  );

  if (section.variant === "block") {
    return (
      <footer {...frame} className="s-primary pt-14 pb-8 sm:pt-20">
        <Container>
          <div className="grid gap-10 text-lg sm:grid-cols-2 lg:grid-cols-[5fr_4fr_3fr]">
            <div className="flex flex-col gap-6">
              {tagline && <p className="max-w-[36ch]">{tagline}</p>}
              {reach}
            </div>
            <OpeningHours ctx={ctx} />
            <SocialLinks ctx={ctx} className="flex-col" />
          </div>
          <Heading as="p" size="s-display" className="mt-16 mb-10 sm:mt-24">
            {name}
          </Heading>
          {rights}
        </Container>
      </footer>
    );
  }
  if (section.variant === "columns") {
    return (
      <footer {...frame} className="s-surface pt-14 pb-8 sm:pt-20">
        <Container>
          <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-[5fr_4fr_4fr]">
            <div className="sm:max-lg:col-span-2">
              <Heading as="p">{name}</Heading>
              {tagline && <p className="s-muted mt-4 max-w-[36ch]">{tagline}</p>}
            </div>
            <div className="flex flex-col gap-5">
              {reach}
              <SocialLinks ctx={ctx} />
            </div>
            <OpeningHours ctx={ctx} />
          </div>
          <div className="s-muted mt-14">{rights}</div>
        </Container>
      </footer>
    );
  }
  return (
    <footer {...frame} className="s-border border-t py-10">
      <Container className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="s-heading text-2xl">{name}</p>
          {tagline && <p className="s-muted mt-1 max-w-[52ch]">{tagline}</p>}
        </div>
        <SocialLinks ctx={ctx} />
        <div className="s-muted">{rights}</div>
      </Container>
    </footer>
  );
}
