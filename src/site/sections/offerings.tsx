import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import type { ImageRef, SectionOf } from "@/lib/site/content-schema";
import { formatDate, formatPrice, headingText, text, type RenderContext } from "../render-context";
import { Container, Heading, PriceLine, Prose, SectionShell, SiteImg, type SectionProps as Props } from "../ui";
import { LetterBoard, MenuBook, PlatePlans, TRADE_SERVICES } from "./signatures";

/** Wide layouts keep the page's whole width where the theme would set the heading beside them. */
const fullWidth = (ctx: RenderContext): "top" | undefined => (ctx.content.theme.headings === "side" ? "top" : undefined);

const thumb = (ctx: RenderContext, image: ImageRef | null | undefined) => (
  <SiteImg ctx={ctx} image={image} sizes="72px" className="s-radius size-18 shrink-0 object-cover" />
);

export function About({ section, ctx }: Props<"about">) {
  const p = section.props;
  const hasImage = Boolean(p.image && ctx.media[p.image.mediaId]);
  const variant = hasImage || section.variant === "statement" ? section.variant : "text";
  const body = text(ctx, p.body);

  if (variant === "text") {
    return (
      <SectionShell id={section.id} ctx={ctx} heading={p.heading} layout={ctx.content.theme.headings === "top" ? "side" : undefined}>
        <Prose value={body} className={cn("text-xl leading-relaxed", ctx.content.theme.headings === "center" && "text-center text-balance [&>*]:mx-auto")} />
      </SectionShell>
    );
  }
  if (variant === "statement") {
    return (
      <SectionShell id={section.id} ctx={ctx} heading={p.heading} tone="primary" layout="side">
        <Prose value={body} className="text-xl leading-relaxed sm:text-2xl" />
        <SiteImg ctx={ctx} image={p.image} sizes="(min-width: 1024px) 60vw, 100vw" className="s-radius mt-12 aspect-[4/3] w-full object-cover sm:aspect-[16/9]" />
      </SectionShell>
    );
  }
  // A wide photo with the words on a painted panel over its corner.
  if (variant === "overlap") {
    return (
      <section id={section.id} data-node-id={section.id} className="s-section">
        <Container className="grid lg:grid-cols-12 lg:items-end">
          <SiteImg ctx={ctx} image={p.image} sizes="(min-width: 1024px) 60vw, 100vw" className="s-radius aspect-[4/3] w-full object-cover lg:col-span-8 lg:col-start-1 lg:row-start-1 lg:aspect-[16/11]" />
          <div className="s-primary s-radius relative -mt-10 ml-5 flex flex-col gap-5 p-6 sm:ml-16 sm:p-10 lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:mt-24 lg:-mb-12 lg:ml-0">
            <Heading>{headingText(ctx, p.heading)}</Heading>
            <Prose value={body} className="text-lg" />
          </div>
        </Container>
      </section>
    );
  }
  // The photo runs to the window's edge on its side; the words keep the page's margin on the other.
  const right = variant === "image_right";
  return (
    <section id={section.id} data-node-id={section.id} className="lg:grid lg:min-h-[42rem] lg:grid-cols-2">
      <div className={cn("relative max-lg:aspect-[4/3]", right && "lg:order-2")}>
        <SiteImg ctx={ctx} image={p.image} sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 size-full object-cover" />
      </div>
      <div className={cn("flex flex-col justify-center gap-6 px-5 py-[var(--site-space)] sm:px-8", right ? "lg:pr-16 lg:pl-[max(2rem,calc(50vw-38rem))]" : "lg:pr-[max(2rem,calc(50vw-38rem))] lg:pl-16")}>
        <Heading>{headingText(ctx, p.heading)}</Heading>
        <Prose value={body} className="text-lg" />
      </div>
    </section>
  );
}

export function Services({ section, ctx }: Props<"services">) {
  const p = section.props;
  const head = { id: section.id, ctx, heading: p.heading, intro: p.intro };
  const Trade = TRADE_SERVICES[section.variant as keyof typeof TRADE_SERVICES];
  if (Trade) return <Trade section={section} ctx={ctx} />;
  const minutes = (n?: number) => (n ? format(ctx.t.site.minutes, { n: String(n) }) : undefined);

  // A price list set in two columns.
  if (section.variant === "list") {
    return (
      <SectionShell {...head}>
        <ul className={cn("gap-x-16", ctx.content.theme.headings !== "side" && p.items.length > 4 && "lg:columns-2", "[&>li]:break-inside-avoid")}>
          {p.items.map((item) => (
            <PriceLine
              key={item.id}
              id={item.id}
              name={text(ctx, item.name)}
              description={text(ctx, item.description)}
              price={formatPrice(ctx, item.price)}
              meta={minutes(item.durationMinutes)}
              photo={thumb(ctx, item.image)}
            />
          ))}
        </ul>
      </SectionShell>
    );
  }

  // Lines as large as headings.
  if (section.variant === "rows") {
    return (
      <SectionShell {...head}>
        <ul className="border-b border-current">
          {p.items.map((item) => (
            <li key={item.id} data-node-id={item.id} className="flex items-center gap-5 border-t border-current py-5 sm:gap-8 sm:py-6">
              <SiteImg ctx={ctx} image={item.image} sizes="112px" className="s-radius size-20 shrink-0 object-cover sm:size-28" />
              <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
                <div className="min-w-0 flex-1 basis-60">
                  <Heading as="p" size="s-item">
                    {headingText(ctx, item.name)}
                  </Heading>
                  {item.description && <p className="s-muted mt-1.5 max-w-[56ch]">{text(ctx, item.description)}</p>}
                </div>
                <p className="flex items-baseline gap-4 whitespace-nowrap tabular-nums">
                  {item.durationMinutes && <span className="s-muted">{minutes(item.durationMinutes)}</span>}
                  {item.price && <span className="text-xl font-bold sm:text-2xl">{formatPrice(ctx, item.price)}</span>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </SectionShell>
    );
  }

  // Labels of different lengths, set one after another like words in a line.
  if (section.variant === "chips") {
    const paint = ["s-primary", "s-surface", ctx.content.theme.colors.accent ? "s-accent" : "s-surface"];
    return (
      <SectionShell {...head} layout={fullWidth(ctx)}>
        <ul className={cn("flex flex-wrap gap-2.5 sm:gap-3.5", ctx.content.theme.headings === "center" && "justify-center")}>
          {p.items.map((item, i) => (
            <li key={item.id} data-node-id={item.id} className={cn("flex max-w-full items-center gap-4 rounded-[1.75rem] py-3 pr-6 sm:gap-5 sm:rounded-[2.75rem] sm:py-4.5 sm:pr-9", ctx.media[item.image?.mediaId ?? ""] ? "pl-3 sm:pl-4.5" : "pl-6 sm:pl-9", paint[i % 3])}>
              <SiteImg ctx={ctx} image={item.image} sizes="80px" className="size-14 shrink-0 rounded-full object-cover sm:size-18" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-baseline gap-x-4">
                  <span className="s-heading min-w-0 text-[clamp(1.35rem,2.6vw,2.25rem)]">{headingText(ctx, item.name)}</span>
                  {item.price && <span className="text-lg font-bold whitespace-nowrap tabular-nums sm:text-xl">{formatPrice(ctx, item.price)}</span>}
                </p>
                {(item.description || item.durationMinutes) && (
                  <p className="s-muted max-w-[44ch]">{[text(ctx, item.description), minutes(item.durationMinutes)].filter(Boolean).join(" · ")}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </SectionShell>
    );
  }

  // Wide and narrow tiles in turn: a photo with its caption, or a painted tile when there is none.
  if (section.variant === "cards") {
    const wide = (i: number) => (i === p.items.length - 1 && i % 2 === 0 ? "sm:col-span-6" : i % 4 === 0 || i % 4 === 3 ? "sm:col-span-4" : "sm:col-span-2");
    return (
      <SectionShell {...head} layout={fullWidth(ctx)}>
        <ul className="grid gap-x-4 gap-y-8 sm:grid-cols-6 sm:gap-x-5 sm:gap-y-10">
          {p.items.map((item, i) => {
            const hasPhoto = Boolean(item.image && ctx.media[item.image.mediaId]);
            const words = (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="s-heading min-w-0 text-xl sm:text-2xl">{headingText(ctx, item.name)}</p>
                  {item.price && <p className="text-lg font-bold whitespace-nowrap tabular-nums">{formatPrice(ctx, item.price)}</p>}
                </div>
                {(item.description || item.durationMinutes) && (
                  <p className="s-muted mt-1.5 max-w-[52ch]">
                    {[text(ctx, item.description), minutes(item.durationMinutes)].filter(Boolean).join(" · ")}
                  </p>
                )}
              </>
            );
            return (
              <li key={item.id} data-node-id={item.id} className={cn("min-w-0", wide(i))}>
                {hasPhoto ? (
                  <>
                    <SiteImg ctx={ctx} image={item.image} sizes="(min-width: 640px) 66vw, 100vw" className="s-radius mb-4 h-64 w-full object-cover sm:h-80" />
                    {words}
                  </>
                ) : (
                  <div className={cn("s-radius flex h-full min-h-36 flex-col justify-end p-5 sm:min-h-44 sm:p-6", i % 4 === 0 ? "s-primary" : "s-surface")}>{words}</div>
                )}
              </li>
            );
          })}
        </ul>
      </SectionShell>
    );
  }

  // A ruled table of prices, the number first.
  return (
    <SectionShell {...head}>
      <ul className={cn("grid gap-x-8 gap-y-9 sm:grid-cols-2", ctx.content.theme.headings !== "side" && "lg:grid-cols-4")}>
        {p.items.map((item) => (
          <li key={item.id} data-node-id={item.id} className="flex min-w-0 flex-col border-t-2 border-[var(--site-primary)] pt-4">
            <SiteImg ctx={ctx} image={item.image} sizes="(min-width: 1024px) 25vw, 50vw" className="s-radius mb-4 aspect-[4/3] w-full object-cover" />
            <p className="text-lg font-semibold break-words">{text(ctx, item.name)}</p>
            {item.description && <p className="s-muted mt-1">{text(ctx, item.description)}</p>}
            {(item.price || item.durationMinutes) && (
              <p className="mt-auto flex flex-wrap items-baseline gap-x-3 pt-3 tabular-nums">
                {item.price && <span className="s-heading text-2xl">{formatPrice(ctx, item.price)}</span>}
                <span className="s-muted">{minutes(item.durationMinutes)}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

export function Products({ section, ctx }: Props<"products">) {
  const p = section.props;
  const shelf = section.variant === "cards";
  return (
    <SectionShell id={section.id} ctx={ctx} heading={p.heading} intro={p.intro} layout={fullWidth(ctx)}>
      <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6", shelf ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
        {p.items.map((item) => (
          <li key={item.id} data-node-id={item.id} className="min-w-0">
            <SiteImg ctx={ctx} image={item.image} sizes="(min-width: 1024px) 33vw, 50vw" className={cn("s-radius mb-4 w-full object-cover", shelf ? "aspect-[4/5]" : "aspect-square")} />
            <p className="text-lg font-semibold break-words">{text(ctx, item.name)}</p>
            {item.price && <p className="tabular-nums">{formatPrice(ctx, item.price)}</p>}
            {item.description && <p className="s-muted mt-1 text-[0.95rem]">{text(ctx, item.description)}</p>}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

export function Offers({ section, ctx }: Props<"offers">) {
  const p = section.props;
  const banner = section.variant === "banner";
  const centered = ctx.content.theme.headings === "center";
  return (
    <SectionShell id={section.id} ctx={ctx} heading={p.heading} tone={ctx.content.theme.colors.accent ? "accent" : "primary"} layout={!banner ? "side" : centered ? "center" : "top"}>
      <ul className="border-b border-current">
        {p.items.map((item) => (
          <li key={item.id} data-node-id={item.id} className={cn("border-t border-current py-6", banner && centered ? "flex flex-col items-center gap-3 text-center" : "flex flex-wrap items-baseline justify-between gap-x-10 gap-y-2")}>
            <div className={cn("min-w-0", banner && centered ? "flex w-full flex-col items-center" : "flex-1 basis-60")}>
              <Heading as="p" size={banner ? "s-title" : "s-item"}>
                {headingText(ctx, item.title)}
              </Heading>
              {item.description && <p className="mt-2 max-w-[56ch]">{text(ctx, item.description)}</p>}
              {item.validUntil && <p className="mt-1 font-semibold">{format(ctx.t.site.validUntil, { date: formatDate(ctx, item.validUntil) })}</p>}
            </div>
            {item.price && <p className={cn("s-heading whitespace-nowrap tabular-nums", banner ? "s-title" : "text-2xl sm:text-3xl")}>{formatPrice(ctx, item.price)}</p>}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

function Dishes({ items, ctx }: { items: SectionOf<"menu">["props"]["categories"][number]["items"]; ctx: RenderContext }) {
  return (
    <ul>
      {items.map((item) => (
        <PriceLine
          key={item.id}
          id={item.id}
          name={text(ctx, item.name)}
          description={text(ctx, item.description)}
          price={formatPrice(ctx, item.price)}
          photo={thumb(ctx, item.image)}
        />
      ))}
    </ul>
  );
}

export function Menu({ section, ctx }: Props<"menu">) {
  const p = section.props;
  const head = { id: section.id, ctx, heading: p.heading, intro: p.intro, layout: fullWidth(ctx) };

  if (section.variant === "book") return <MenuBook section={section} ctx={ctx} />;
  if (section.variant === "letterboard") return <LetterBoard section={section} ctx={ctx} />;
  // The name of each course stays in view beside its dishes.
  if (section.variant === "board") {
    return (
      <SectionShell {...head}>
        {p.categories.map((category) => (
          <div key={category.id} data-node-id={category.id} className="grid gap-x-16 gap-y-3 border-t border-current py-8 md:grid-cols-[4fr_7fr]">
            <h3 className="s-heading text-[clamp(1.8rem,3.4vw,3rem)] md:sticky md:top-24 md:self-start">{headingText(ctx, category.name)}</h3>
            <Dishes items={category.items} ctx={ctx} />
          </div>
        ))}
      </SectionShell>
    );
  }
  // A printed menu: courses follow each other down two columns. "Cards" are sheets lying side by side.
  const sheets = section.variant === "cards";
  return (
    <SectionShell {...head}>
      <div className={cn("gap-x-6 md:columns-2 [&>div]:break-inside-avoid", !sheets && "md:gap-x-16")}>
        {p.categories.map((category) => (
          <div key={category.id} data-node-id={category.id} className={cn(sheets ? "s-surface s-radius mb-6 p-6 sm:p-8" : "mb-11")}>
            <h3 className="s-heading mb-2 text-2xl sm:text-3xl">{headingText(ctx, category.name)}</h3>
            <Dishes items={category.items} ctx={ctx} />
          </div>
        ))}
      </div>
    </SectionShell>
  );
}

export function Memberships({ section, ctx }: Props<"memberships">) {
  const p = section.props;
  const per = ctx.t.site.perPeriod;
  const head = { id: section.id, ctx, heading: p.heading, intro: p.intro };

  if (section.variant === "plates") return <PlatePlans section={section} ctx={ctx} />;
  if (section.variant === "table") {
    return (
      <SectionShell {...head}>
        <ul>
          {p.plans.map((plan) => (
            <PriceLine
              key={plan.id}
              id={plan.id}
              name={text(ctx, plan.name)}
              description={plan.features.map((f) => text(ctx, f)).join(" · ")}
              price={`${formatPrice(ctx, plan.price)} / ${per[plan.period]}`}
            />
          ))}
        </ul>
      </SectionShell>
    );
  }
  // Columns of one price board; the plan the owner recommends is painted.
  return (
    <SectionShell {...head} layout={fullWidth(ctx)}>
      <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {p.plans.map((plan) => (
          <li
            key={plan.id}
            data-node-id={plan.id}
            className={cn("s-radius flex flex-col gap-5 p-6 sm:p-7", plan.highlighted ? "s-primary" : "s-surface")}
          >
            <p className="s-heading text-2xl sm:text-3xl">{headingText(ctx, plan.name)}</p>
            {plan.features.length > 0 && (
              <ul className="flex flex-col gap-2.5">
                {plan.features.map((f, i) => (
                  <li key={i} className="flex gap-2.5">
                    <Icon name="check" className="mt-1 size-4.5" />
                    {text(ctx, f)}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-auto flex flex-wrap items-baseline gap-x-2 border-t border-current pt-4">
              <span className="s-heading text-3xl tabular-nums">{formatPrice(ctx, plan.price)}</span>
              <span>{per[plan.period]}</span>
            </p>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

export function Schedule({ section, ctx }: Props<"schedule">) {
  const p = section.props;
  const days = ctx.t.calendar.weekdays;
  const entries = [...p.entries].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  const byDay = days.map((name, day) => ({ name, entries: entries.filter((e) => e.day === day) })).filter((d) => d.entries.length);

  if (section.variant === "by_day") {
    return (
      <SectionShell id={section.id} ctx={ctx} heading={p.heading} layout={fullWidth(ctx)}>
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {byDay.map((day) => (
            <div key={day.name} className="border-t-2 border-current pt-3">
              <h3 className="s-heading mb-4 text-xl sm:text-2xl">{day.name}</h3>
              <ul className="flex flex-col gap-4">
                {day.entries.map((e) => (
                  <li key={e.id} data-node-id={e.id}>
                    <p className="tabular-nums">
                      {e.start}–{e.end}
                    </p>
                    <p className="text-lg font-semibold">{text(ctx, e.name)}</p>
                    {e.instructor && <p className="s-muted">{e.instructor}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id} ctx={ctx} heading={p.heading}>
      {byDay.map((day) => (
        <div key={day.name} className="s-border grid gap-x-10 gap-y-3 border-t py-6 sm:grid-cols-[11rem_1fr]">
          <h3 className="s-heading text-xl">{day.name}</h3>
          <ul className="flex flex-col gap-3">
            {day.entries.map((e) => (
              <li key={e.id} data-node-id={e.id} className="flex flex-wrap items-baseline gap-x-6">
                <span className="w-28 shrink-0 whitespace-nowrap tabular-nums">
                  {e.start}–{e.end}
                </span>
                <span className="text-lg font-semibold">{text(ctx, e.name)}</span>
                {e.instructor && <span className="s-muted">{e.instructor}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </SectionShell>
  );
}
