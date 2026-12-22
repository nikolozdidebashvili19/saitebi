import { hasOpeningHours } from "@/lib/booking";
import { cn } from "@/lib/cn";
import { phoneDigits, text, type RenderContext } from "../render-context";
import { BookingForm } from "../booking-form";
import { SiteForm } from "../site-form";
import { Container, Prose, SectionHeading, SectionShell, SiteImg, type SectionProps as Props } from "../ui";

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

  if (section.variant === "split") {
    return (
      <SectionShell id={section.id} tone="surface">
        <Container className="grid gap-10 md:grid-cols-[2fr_3fr] md:gap-16">
          <div>
            <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} />
            {instructions && <Prose value={instructions} className="s-muted -mt-4" />}
          </div>
          <div className="s-radius min-w-0 bg-[var(--site-bg)] p-6 sm:p-8">{form}</div>
        </Container>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id} tone="surface">
      <Container className="max-w-2xl">
        <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} align="center" />
        {instructions && <Prose value={instructions} className="s-muted mb-8 text-center" />}
        {form}
      </Container>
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
          <dd className="tabular-nums">{h.closed ? ctx.t.site.closed : `${h.open}–${h.close}`}</dd>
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

  const details = (
    <div className="flex flex-col gap-7">
      {show.phone && info.phone && (
        <div>
          <p className="s-eyebrow s-muted mb-1">{ts.phone}</p>
          <a href={`tel:+${phoneDigits(info.phone)}`} className="s-underline text-xl font-medium">
            {info.phone}
          </a>
        </div>
      )}
      {show.email && info.email && (
        <div>
          <p className="s-eyebrow s-muted mb-1">{ts.email}</p>
          <a href={`mailto:${info.email}`} className="s-underline text-lg">
            {info.email}
          </a>
        </div>
      )}
      {show.address && info.address && (
        <div>
          <p className="s-eyebrow s-muted mb-1">{ts.address}</p>
          <p className="text-lg">{info.address}</p>
        </div>
      )}
      {show.hours && (info.workingHours?.length ?? 0) > 0 && (
        <div>
          <p className="s-eyebrow s-muted mb-2">{ts.openingHours}</p>
          <OpeningHours ctx={ctx} />
        </div>
      )}
      {show.socials && (info.socialLinks?.length ?? 0) > 0 && (
        <div>
          <p className="s-eyebrow s-muted mb-2">{ts.followUs}</p>
          <SocialLinks ctx={ctx} />
        </div>
      )}
    </div>
  );
  const form = show.form ? (
    <div className="s-surface s-radius p-6 sm:p-8">
      <SiteForm websiteId={ctx.websiteId} kind="contact" disabled={ctx.mode !== "published"} services={[]} t={ts.form} />
    </div>
  ) : null;

  if (section.variant === "centered") {
    return (
      <SectionShell id={section.id}>
        <Container className="flex max-w-2xl flex-col items-center gap-10 text-center [&_dl]:mx-auto [&_dl]:text-left [&_ul]:justify-center">
          <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} align="center" />
          {details}
          {form && <div className="w-full text-left">{form}</div>}
        </Container>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id}>
      <Container className={cn("grid gap-12", form && "md:grid-cols-2 md:gap-16")}>
        <div>
          <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} />
          {details}
        </div>
        {form}
      </Container>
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
      className={cn("h-[380px] w-full border-0", section.variant === "boxed" && "s-radius")}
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
    <SectionShell id={section.id}>
      <Container>
        <SectionHeading ctx={ctx} heading={section.props.heading} />
        {frame}
        {link}
      </Container>
    </SectionShell>
  );
}

export function Footer({ section, ctx }: Props<"footer">) {
  const tagline = text(ctx, section.props.tagline);
  const year = new Date().getFullYear();
  const info = ctx.info;

  if (section.variant === "columns") {
    return (
      <footer id={section.id} data-node-id={section.id} className="s-surface s-border border-t py-14">
        <Container className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <p className="s-heading text-2xl">{ctx.businessName}</p>
            {tagline && <p className="s-muted mt-3 max-w-sm">{tagline}</p>}
          </div>
          <div className="flex flex-col gap-2 text-sm">
            {info.phone && (
              <a href={`tel:+${phoneDigits(info.phone)}`} className="s-underline">
                {info.phone}
              </a>
            )}
            {info.email && (
              <a href={`mailto:${info.email}`} className="s-underline">
                {info.email}
              </a>
            )}
            {info.address && <p className="s-muted">{info.address}</p>}
            <SocialLinks ctx={ctx} className="mt-2" />
          </div>
          <OpeningHours ctx={ctx} className="text-sm" />
        </Container>
        <Container className="s-muted mt-12 text-sm">
          © {year} {ctx.businessName}. {ctx.t.site.rights}
        </Container>
      </footer>
    );
  }
  return (
    <footer id={section.id} data-node-id={section.id} className="s-border border-t py-10">
      <Container className="flex flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="s-heading text-lg">{ctx.businessName}</p>
          {tagline && <p className="s-muted">{tagline}</p>}
        </div>
        <SocialLinks ctx={ctx} />
        <p className="s-muted">
          © {year} {ctx.businessName}
        </p>
      </Container>
    </footer>
  );
}
