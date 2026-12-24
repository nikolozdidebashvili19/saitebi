import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import type { ImageRef } from "@/lib/site/content-schema";
import { headingText, text } from "../render-context";
import { Container, Heading, SectionShell, SiteImg, type SectionProps as Props } from "../ui";
import { GalleryWall } from "./signatures";

export function Gallery({ section, ctx }: Props<"gallery">) {
  const p = section.props;
  const images = p.images.filter((img) => ctx.media[img.mediaId]);
  if (images.length === 0) return null;
  const ratio = (img: ImageRef) => {
    const { width, height } = ctx.media[img.mediaId];
    return width && height ? Math.min(Math.max(width / height, 0.66), 1.8) : 1;
  };

  // A strip of whole photos as tall as each other: swipe on phones, scroll or keys on desktop.
  if (section.variant === "carousel" && images.length > 2) {
    const heading = headingText(ctx, p.heading);
    return (
      <section id={section.id} data-node-id={section.id} className="s-section">
        {heading && (
          <Container className="mb-9 sm:mb-12">
            <Heading>{heading}</Heading>
          </Container>
        )}
        <ul tabIndex={0} aria-label={heading || undefined} className="flex snap-x gap-3 overflow-x-auto px-5 pb-4 sm:gap-4 sm:px-8 xl:px-[max(2rem,calc(50vw-38rem))]">
          {images.map((img, i) => (
            <li key={`${img.mediaId}-${i}`} style={{ aspectRatio: ratio(img) }} className="h-[52vw] max-h-[34rem] shrink-0 snap-center sm:h-[44vw]">
              <SiteImg ctx={ctx} image={img} sizes="(min-width: 640px) 50vw, 80vw" className="s-radius size-full object-cover" />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <SectionShell id={section.id} ctx={ctx} heading={p.heading} layout={ctx.content.theme.headings === "side" ? "top" : undefined}>
      {images.length < 3 ? (
        <ul className={cn("grid gap-3", images.length === 2 && "sm:grid-cols-2")}>
          {images.map((img, i) => (
            <li key={`${img.mediaId}-${i}`}>
              <SiteImg ctx={ctx} image={img} sizes="100vw" className={cn("s-radius aspect-[4/3] w-full object-cover", images.length === 1 && "sm:aspect-[21/9]")} />
            </li>
          ))}
        </ul>
      ) : section.variant === "wall" ? (
        <GalleryWall images={images} ctx={ctx} />
      ) : section.variant === "rows" ? (
        // Whole rows of photos in their own proportions, all as tall as each other.
        <ul className="flex flex-wrap gap-2 sm:gap-3">
          {images.map((img, i) => (
            <li key={`${img.mediaId}-${i}`} style={{ flex: `${ratio(img)} 1 calc(${ratio(img)} * clamp(9rem, 24vw, 17rem))` }} className="h-44 min-w-0 sm:h-80">
              <SiteImg ctx={ctx} image={img} sizes="(min-width: 768px) 40vw, 60vw" className="s-radius size-full object-cover" />
            </li>
          ))}
        </ul>
      ) : section.variant === "masonry" ? (
        <ul className="columns-2 gap-3 sm:gap-5 lg:columns-3 [&>li]:mb-3 sm:[&>li]:mb-5">
          {images.map((img, i) => (
            <li key={`${img.mediaId}-${i}`} className="break-inside-avoid">
              <SiteImg ctx={ctx} image={img} sizes="(min-width: 1024px) 33vw, 50vw" className="s-radius w-full" />
            </li>
          ))}
        </ul>
      ) : (
        // One large photo, the rest closing up around it.
        <ul className="grid grid-flow-dense grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {images.map((img, i) => (
            <li key={`${img.mediaId}-${i}`} className={cn("aspect-square", i % 7 === 0 && "col-span-2 row-span-2")}>
              <SiteImg ctx={ctx} image={img} sizes={i % 7 === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} className="s-radius size-full object-cover" />
            </li>
          ))}
        </ul>
      )}
    </SectionShell>
  );
}

export function Team({ section, ctx }: Props<"team">) {
  const p = section.props;
  const hasPhotos = p.members.some((m) => m.photo && ctx.media[m.photo.mediaId]);
  const list = section.variant === "list" || !hasPhotos || p.members.length === 1;
  const portrait = (m: (typeof p.members)[number], sizes: string, className: string) =>
    m.photo && ctx.media[m.photo.mediaId] ? (
      <SiteImg ctx={ctx} image={m.photo} sizes={sizes} className={cn("s-radius object-cover", className)} />
    ) : (
      // Initial instead of a stock photo: we never show people who are not the owner's team.
      <div aria-hidden className={cn("s-radius s-heading s-primary flex p-4 leading-none", className)}>
        {headingText(ctx, m.name).charAt(0)}
      </div>
    );

  if (list) {
    return (
      <SectionShell id={section.id} ctx={ctx} heading={p.heading} intro={p.intro} tone="surface">
        <ul className="border-t border-current">
          {p.members.map((m) => (
            <li key={m.id} data-node-id={m.id} className="s-border flex items-start gap-5 border-b py-6 sm:gap-8">
              {hasPhotos && portrait(m, "128px", "size-24 shrink-0 items-center justify-center text-4xl sm:size-32")}
              <div className="min-w-0">
                <p className="s-heading text-2xl sm:text-3xl">{headingText(ctx, m.name)}</p>
                {m.role && <p className="mt-1 font-medium">{text(ctx, m.role)}</p>}
                {m.bio && <p className="s-muted mt-2 max-w-[60ch]">{text(ctx, m.bio)}</p>}
              </div>
            </li>
          ))}
        </ul>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id} ctx={ctx} heading={p.heading} intro={p.intro} tone="surface" layout={ctx.content.theme.headings === "side" ? "top" : undefined}>
      <ul className={cn("grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6", p.members.length > 3 ? "lg:grid-cols-4" : p.members.length === 3 && "lg:grid-cols-3")}>
        {p.members.map((m, i) => (
          // Every second portrait hangs lower.
          <li key={m.id} data-node-id={m.id} className={cn("min-w-0", i % 2 === 1 && "lg:mt-14")}>
            {portrait(m, "(min-width: 1024px) 25vw, 50vw", `${p.members.length === 2 ? "aspect-[4/5] lg:aspect-square" : "aspect-[4/5]"} w-full items-end text-[clamp(4rem,11vw,9rem)]`)}
            <p className="s-heading mt-4 text-xl sm:text-2xl">{headingText(ctx, m.name)}</p>
            {m.role && <p className="mt-1 font-medium">{text(ctx, m.role)}</p>}
            {m.bio && <p className="s-muted mt-1.5 text-[0.95rem]">{text(ctx, m.bio)}</p>}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <p role="img" aria-label={label} className="flex gap-0.5 text-[var(--site-primary)]">
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} aria-hidden viewBox="0 0 20 20" className="size-4.5" fill={n <= rating ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round">
          <path d="M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.8L10 14.8l-5.1 2.8L6 11.8l-4.3-4 5.8-.7z" />
        </svg>
      ))}
    </p>
  );
}

export function Reviews({ section, ctx }: Props<"reviews">) {
  const p = section.props;
  const review = (r: (typeof p.items)[number], className: string, big: boolean) => (
    <li key={r.id} data-node-id={r.id} className={cn("flex flex-col gap-4", className)}>
      {r.rating && <Stars rating={r.rating} label={format(ctx.t.site.rating, { n: String(r.rating) })} />}
      <blockquote className={big ? "s-heading max-w-[26ch] text-[clamp(1.7rem,3.4vw,2.9rem)] leading-tight" : "max-w-[60ch] text-lg"}>„{text(ctx, r.text)}“</blockquote>
      <p className={cn("font-semibold", !big && "mt-auto")}>{r.author}</p>
    </li>
  );

  // Every opinion in large type, one under another.
  if (section.variant === "quotes") {
    return (
      <SectionShell id={section.id} ctx={ctx} heading={p.heading} tone="surface">
        <ul className="flex flex-col gap-14 sm:gap-20">{p.items.map((r, i) => review(r, i % 2 === 1 ? "lg:ml-[25%]" : "", true))}</ul>
      </SectionShell>
    );
  }
  // The first opinion leads, the others stand in columns beside and under it.
  return (
    <SectionShell id={section.id} ctx={ctx} heading={p.heading} tone="surface" layout={ctx.content.theme.headings === "side" ? "top" : undefined}>
      <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {p.items.map((r, i) => review(r, i === 0 ? "sm:col-span-2" : "border-t border-current pt-5", i === 0))}
      </ul>
    </SectionShell>
  );
}

export function Faq({ section, ctx }: Props<"faq">) {
  const p = section.props;
  if (section.variant === "two_column") {
    return (
      <SectionShell id={section.id} ctx={ctx} heading={p.heading}>
        <dl>
          {p.items.map((item) => (
            <div key={item.id} data-node-id={item.id} className="s-border grid gap-x-12 gap-y-2 border-t py-6 md:grid-cols-2">
              <dt className="text-lg font-semibold">{text(ctx, item.question)}</dt>
              <dd className="s-muted s-prose">{text(ctx, item.answer)}</dd>
            </div>
          ))}
        </dl>
      </SectionShell>
    );
  }
  return (
    <SectionShell id={section.id} ctx={ctx} heading={p.heading}>
      <div className="s-border border-t">
        {p.items.map((item) => (
          <details key={item.id} data-node-id={item.id} className="s-details s-border border-b">
            <summary className="flex items-center justify-between gap-6 py-5 text-lg font-semibold sm:text-xl">
              {text(ctx, item.question)}
              <span className="s-chevron shrink-0">
                <Icon name="chevron-right" className="size-5 rotate-90" />
              </span>
            </summary>
            <p className="s-muted s-prose pr-10 pb-6">{text(ctx, item.answer)}</p>
          </details>
        ))}
      </div>
    </SectionShell>
  );
}
