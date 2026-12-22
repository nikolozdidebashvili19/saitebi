import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { text } from "../render-context";
import { Container, SectionHeading, SectionShell, SiteImg, type SectionProps as Props } from "../ui";

export function Gallery({ section, ctx }: Props<"gallery">) {
  const p = section.props;
  const images = p.images.filter((img) => ctx.media[img.mediaId]);
  if (images.length === 0) return null;

  if (section.variant === "carousel") {
    return (
      <SectionShell id={section.id}>
        <Container>
          <SectionHeading ctx={ctx} heading={p.heading} />
        </Container>
        {/* Native horizontal scrolling with snap points: swipe on phones, scroll or keys on desktop. */}
        <ul tabIndex={0} aria-label={text(ctx, p.heading) || undefined} className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 sm:px-8">
          {images.map((img, i) => (
            <li key={`${img.mediaId}-${i}`} className="w-[80vw] shrink-0 snap-center sm:w-[45vw] lg:w-[32vw]">
              <SiteImg ctx={ctx} image={img} sizes="(min-width: 1024px) 32vw, 80vw" className="s-radius aspect-[4/5] w-full object-cover" />
            </li>
          ))}
        </ul>
      </SectionShell>
    );
  }

  return (
    <SectionShell id={section.id}>
      <Container>
        <SectionHeading ctx={ctx} heading={p.heading} />
        {section.variant === "masonry" ? (
          <ul className="columns-2 gap-4 md:columns-3 [&>li]:mb-4">
            {images.map((img, i) => (
              <li key={`${img.mediaId}-${i}`} className="break-inside-avoid">
                <SiteImg ctx={ctx} image={img} sizes="(min-width: 768px) 33vw, 50vw" className="s-radius w-full" />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
            {images.map((img, i) => (
              <li key={`${img.mediaId}-${i}`}>
                <SiteImg ctx={ctx} image={img} sizes="(min-width: 768px) 33vw, 50vw" className="s-radius aspect-square w-full object-cover" />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </SectionShell>
  );
}

export function Team({ section, ctx }: Props<"team">) {
  const p = section.props;
  const list = section.variant === "list";
  return (
    <SectionShell id={section.id}>
      <Container>
        <SectionHeading ctx={ctx} heading={p.heading} intro={p.intro} />
        <ul className={cn("grid gap-8", list ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4")}>
          {p.members.map((m) => {
            const hasPhoto = Boolean(m.photo && ctx.media[m.photo.mediaId]);
            return (
              <li key={m.id} data-node-id={m.id} className={cn(list ? "flex items-start gap-5" : "flex flex-col gap-3")}>
                {hasPhoto ? (
                  <SiteImg
                    ctx={ctx}
                    image={m.photo}
                    sizes={list ? "96px" : "(min-width: 1024px) 25vw, 50vw"}
                    className={cn("s-radius object-cover", list ? "size-24 shrink-0" : "aspect-[4/5] w-full")}
                  />
                ) : (
                  // Initial instead of a stock photo: we never show people who are not the owner's team.
                  <div
                    aria-hidden
                    className={cn("s-surface s-radius s-heading flex items-center justify-center text-3xl", list ? "size-24 shrink-0" : "aspect-[4/5] w-full")}
                  >
                    {text(ctx, m.name).charAt(0)}
                  </div>
                )}
                <div>
                  <p className="text-lg font-medium">{text(ctx, m.name)}</p>
                  {m.role && <p className="s-muted">{text(ctx, m.role)}</p>}
                  {m.bio && <p className="s-muted mt-2 text-sm">{text(ctx, m.bio)}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </SectionShell>
  );
}

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <p aria-label={label} className="tracking-widest text-[var(--site-primary)]">
      <span aria-hidden>{"★".repeat(rating)}</span>
      <span aria-hidden className="s-muted">
        {"★".repeat(5 - rating)}
      </span>
    </p>
  );
}

export function Reviews({ section, ctx }: Props<"reviews">) {
  const p = section.props;
  const quotes = section.variant === "quotes";
  return (
    <SectionShell id={section.id} tone="surface">
      <Container className={quotes ? "max-w-4xl" : undefined}>
        <SectionHeading ctx={ctx} heading={p.heading} align={quotes ? "center" : "start"} />
        <ul className={cn("grid gap-6", quotes ? "gap-14" : "md:grid-cols-2 lg:grid-cols-3")}>
          {p.items.map((r) => (
            <li
              key={r.id}
              data-node-id={r.id}
              className={cn("flex flex-col gap-4", quotes ? "items-center text-center" : "s-radius bg-[var(--site-bg)] p-7")}
            >
              {r.rating && <Stars rating={r.rating} label={format(ctx.t.site.rating, { n: String(r.rating) })} />}
              <blockquote className={cn(quotes ? "s-heading text-2xl font-normal italic" : "text-[1.05rem]")}>
                „{text(ctx, r.text)}“
              </blockquote>
              <p className="s-muted font-medium">— {r.author}</p>
            </li>
          ))}
        </ul>
      </Container>
    </SectionShell>
  );
}

export function Faq({ section, ctx }: Props<"faq">) {
  const p = section.props;
  if (section.variant === "two_column") {
    return (
      <SectionShell id={section.id}>
        <Container>
          <SectionHeading ctx={ctx} heading={p.heading} />
          <dl className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            {p.items.map((item) => (
              <div key={item.id} data-node-id={item.id}>
                <dt className="text-lg font-medium">{text(ctx, item.question)}</dt>
                <dd className="s-muted s-prose mt-2">{text(ctx, item.answer)}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id}>
      <Container className="max-w-3xl">
        <SectionHeading ctx={ctx} heading={p.heading} />
        <div>
          {p.items.map((item) => (
            <details key={item.id} data-node-id={item.id} className="s-details s-border border-b py-5">
              <summary className="flex items-center justify-between gap-4 text-lg font-medium">
                {text(ctx, item.question)}
                <span aria-hidden className="s-chevron s-muted shrink-0">
                  ⌄
                </span>
              </summary>
              <p className="s-muted s-prose mt-3">{text(ctx, item.answer)}</p>
            </details>
          ))}
        </div>
      </Container>
    </SectionShell>
  );
}
