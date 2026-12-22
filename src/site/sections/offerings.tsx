import type { ReactNode } from "react";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { formatDate, formatPrice, text } from "../render-context";
import { Container, Prose, SectionHeading, SectionShell, SiteImg, type SectionProps as Props } from "../ui";

export function About({ section, ctx }: Props<"about">) {
  const p = section.props;
  const hasImage = Boolean(p.image && ctx.media[p.image.mediaId]);
  const variant = hasImage ? section.variant : "text";

  if (variant === "text") {
    return (
      <SectionShell id={section.id}>
        <Container className="max-w-3xl">
          <h2 className="s-heading mb-8 text-3xl sm:text-4xl">{text(ctx, p.heading)}</h2>
          <Prose value={text(ctx, p.body)} className="text-lg" />
        </Container>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id}>
      <Container className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <SiteImg
          ctx={ctx}
          image={p.image}
          sizes="(min-width: 768px) 50vw, 100vw"
          className={cn("s-radius aspect-[4/5] w-full object-cover", variant === "image_right" && "md:order-2")}
        />
        <div>
          <h2 className="s-heading mb-8 text-3xl sm:text-4xl">{text(ctx, p.heading)}</h2>
          <Prose value={text(ctx, p.body)} className="text-lg" />
        </div>
      </Container>
    </SectionShell>
  );
}

/** A name … price row, used by service lists and menus. */
function PriceRow({
  id,
  name,
  description,
  price,
  meta,
  photo,
}: {
  id: string;
  name: string;
  description?: string;
  price: string;
  meta?: string;
  photo?: ReactNode;
}) {
  return (
    <li data-node-id={id} className="s-border flex items-start gap-5 border-b py-5 last:border-b-0">
      {photo}
      <div className="min-w-0 flex-1">
        <p className="text-lg font-medium">{name}</p>
        {description && <p className="s-muted mt-1">{description}</p>}
        {meta && <p className="s-muted mt-1 text-sm">{meta}</p>}
      </div>
      {price && <p className="shrink-0 text-lg font-semibold whitespace-nowrap tabular-nums">{price}</p>}
    </li>
  );
}

export function Services({ section, ctx }: Props<"services">) {
  const p = section.props;
  const minutes = (n?: number) => (n ? format(ctx.t.site.minutes, { n: String(n) }) : undefined);

  if (section.variant === "list") {
    return (
      <SectionShell id={section.id}>
        <Container className="max-w-3xl">
          <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} />
          <ul>
            {p.items.map((item) => (
              <PriceRow
                key={item.id}
                id={item.id}
                name={text(ctx, item.name)}
                description={text(ctx, item.description)}
                price={formatPrice(ctx, item.price)}
                meta={minutes(item.durationMinutes)}
                photo={<SiteImg ctx={ctx} image={item.image} sizes="80px" className="s-radius size-20 shrink-0 object-cover" />}
              />
            ))}
          </ul>
        </Container>
      </SectionShell>
    );
  }

  return (
    <SectionShell id={section.id} tone={section.variant === "cards" ? "surface" : "bg"}>
      <Container>
        <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} />
        <ul className={cn("grid gap-5 sm:grid-cols-2", section.variant === "cards" ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
          {p.items.map((item) => (
            <li
              key={item.id}
              data-node-id={item.id}
              className={cn(
                "s-radius flex flex-col gap-2 p-6",
                section.variant === "cards" ? "bg-[var(--site-bg)]" : "s-border border",
              )}
            >
              <SiteImg ctx={ctx} image={item.image} sizes="(min-width: 1024px) 33vw, 100vw" className="s-radius mb-3 aspect-[4/3] w-full object-cover" />
              <p className="text-lg font-medium">{text(ctx, item.name)}</p>
              {item.description && <p className="s-muted">{text(ctx, item.description)}</p>}
              {(item.price || item.durationMinutes) && (
                <p className="mt-auto flex items-baseline justify-between gap-3 pt-3">
                  <span className="text-lg font-semibold tabular-nums">{formatPrice(ctx, item.price)}</span>
                  <span className="s-muted text-sm">{minutes(item.durationMinutes)}</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

export function Products({ section, ctx }: Props<"products">) {
  const p = section.props;
  return (
    <SectionShell id={section.id} tone="surface">
      <Container>
        <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} />
        <ul className={cn("grid gap-6 sm:grid-cols-2", section.variant === "grid" ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
          {p.items.map((item) => (
            <li key={item.id} data-node-id={item.id} className="flex flex-col gap-2">
              <SiteImg ctx={ctx} image={item.image} sizes="(min-width: 1024px) 25vw, 50vw" className="s-radius mb-2 aspect-square w-full object-cover" />
              <p className="font-medium">{text(ctx, item.name)}</p>
              {item.description && <p className="s-muted text-sm">{text(ctx, item.description)}</p>}
              {item.price && <p className="font-semibold tabular-nums">{formatPrice(ctx, item.price)}</p>}
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

export function Offers({ section, ctx }: Props<"offers">) {
  const p = section.props;
  const banner = section.variant === "banner";
  return (
    <SectionShell id={section.id}>
      <Container>
        <SectionHeading ctx={ctx} heading={p.heading} />
        <ul className={cn("grid gap-5", !banner && "sm:grid-cols-2 lg:grid-cols-3")}>
          {p.items.map((item) => (
            <li
              key={item.id}
              data-node-id={item.id}
              className={cn(
                "s-radius flex flex-col gap-2 p-7",
                banner ? "bg-[var(--site-primary)] text-[var(--site-primary-text)] sm:flex-row sm:items-center sm:justify-between" : "s-surface",
              )}
            >
              <div>
                <p className="s-heading text-2xl">{text(ctx, item.title)}</p>
                {item.description && <p className={cn("mt-2", !banner && "s-muted")}>{text(ctx, item.description)}</p>}
                {item.validUntil && (
                  <p className={cn("mt-2 text-sm", !banner && "s-muted")}>
                    {format(ctx.t.site.validUntil, { date: formatDate(ctx, item.validUntil) })}
                  </p>
                )}
              </div>
              {item.price && <p className="text-2xl font-semibold whitespace-nowrap tabular-nums">{formatPrice(ctx, item.price)}</p>}
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

export function Menu({ section, ctx }: Props<"menu">) {
  const p = section.props;
  const cards = section.variant === "cards";
  return (
    <SectionShell id={section.id}>
      <Container className={cards ? undefined : "max-w-4xl"}>
        <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} align={cards ? "start" : "center"} />
        <div className={cn("grid gap-12", cards && "md:grid-cols-2 md:gap-8")}>
          {p.categories.map((category) => (
            <div key={category.id} data-node-id={category.id} className={cn(cards && "s-surface s-radius p-7")}>
              <h3 className={cn("s-heading mb-2 text-2xl", !cards && "text-center")}>{text(ctx, category.name)}</h3>
              <ul>
                {category.items.map((item) => (
                  <PriceRow
                    key={item.id}
                    id={item.id}
                    name={text(ctx, item.name)}
                    description={text(ctx, item.description)}
                    price={formatPrice(ctx, item.price)}
                    photo={<SiteImg ctx={ctx} image={item.image} sizes="80px" className="s-radius size-20 shrink-0 object-cover" />}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>
    </SectionShell>
  );
}

export function Memberships({ section, ctx }: Props<"memberships">) {
  const p = section.props;
  const per = ctx.t.site.perPeriod;

  if (section.variant === "table") {
    return (
      <SectionShell id={section.id}>
        <Container className="max-w-3xl">
          <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} />
          <ul>
            {p.plans.map((plan) => (
              <PriceRow
                key={plan.id}
                id={plan.id}
                name={text(ctx, plan.name)}
                description={plan.features.map((f) => text(ctx, f)).join(" · ")}
                price={`${formatPrice(ctx, plan.price)} / ${per[plan.period]}`}
              />
            ))}
          </ul>
        </Container>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id} tone="surface">
      <Container>
        <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} align="center" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {p.plans.map((plan) => (
            <li
              key={plan.id}
              data-node-id={plan.id}
              className={cn("s-radius flex flex-col gap-4 bg-[var(--site-bg)] p-7", plan.highlighted && "ring-2 ring-[var(--site-primary)]")}
            >
              <p className="s-heading text-xl">{text(ctx, plan.name)}</p>
              <p>
                <span className="text-4xl font-semibold tabular-nums">{formatPrice(ctx, plan.price)}</span>
                <span className="s-muted"> / {per[plan.period]}</span>
              </p>
              {plan.features.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex gap-2">
                      <span aria-hidden className="text-[var(--site-primary)]">✓</span>
                      {text(ctx, f)}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

export function Schedule({ section, ctx }: Props<"schedule">) {
  const p = section.props;
  const days = ctx.t.calendar.weekdays;
  const entries = [...p.entries].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));

  if (section.variant === "by_day") {
    const byDay = days.map((name, day) => ({ name, entries: entries.filter((e) => e.day === day) })).filter((d) => d.entries.length);
    return (
      <SectionShell id={section.id}>
        <Container>
          <SectionHeading ctx={ctx} heading={p.heading} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {byDay.map((day) => (
              <div key={day.name} className="s-surface s-radius p-5">
                <h3 className="s-heading mb-3 text-lg">{day.name}</h3>
                <ul className="flex flex-col gap-3">
                  {day.entries.map((e) => (
                    <li key={e.id} data-node-id={e.id}>
                      <p className="font-medium tabular-nums">
                        {e.start}–{e.end}
                      </p>
                      <p>{text(ctx, e.name)}</p>
                      {e.instructor && <p className="s-muted text-sm">{e.instructor}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id}>
      <Container className="max-w-4xl">
        <SectionHeading ctx={ctx} heading={p.heading} />
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} data-node-id={e.id} className="s-border border-b last:border-b-0">
                  <td className="py-4 pr-6 font-medium whitespace-nowrap">{days[e.day]}</td>
                  <td className="py-4 pr-6 whitespace-nowrap tabular-nums">
                    {e.start}–{e.end}
                  </td>
                  <td className="py-4 pr-6">{text(ctx, e.name)}</td>
                  <td className="s-muted py-4">{e.instructor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Container>
    </SectionShell>
  );
}
