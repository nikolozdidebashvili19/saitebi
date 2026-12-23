import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { SectionOf } from "@/lib/site/content-schema";
import { headingText, text, type RenderContext } from "../render-context";
import { ActionLink, Container, Heading, SiteImg, type SectionProps as Props } from "../ui";
import { PAINTED_LAYOUTS } from "./hero-layouts";
import { COVER, Facts, firstPrices } from "./hero-parts";

/** The words of the opening screen, for the layouts to place. */
function heroWords(p: SectionOf<"hero">["props"], ctx: RenderContext) {
  const eyebrow = text(ctx, p.eyebrow);
  const subheading = text(ctx, p.subheading);
  const heading = (size: "s-display" | "s-display-half", className?: string): ReactNode => (
    <Heading as="h1" size={size} className={className}>
      {headingText(ctx, p.heading)}
    </Heading>
  );
  const lead = (subheading || eyebrow) && (
    <div className="max-w-[52ch] text-lg sm:text-xl">
      {subheading && <p>{subheading}</p>}
      {eyebrow && <p className={cn("font-semibold", subheading && "mt-3")}>{eyebrow}</p>}
    </div>
  );
  const actions = (p.primaryAction || p.secondaryAction) && (
    <div className="flex flex-wrap gap-3">
      <ActionLink ctx={ctx} action={p.primaryAction} />
      <ActionLink ctx={ctx} action={p.secondaryAction} variant="secondary" />
    </div>
  );
  return { heading, lead, actions };
}

export function Hero({ section, ctx }: Props<"hero">) {
  const p = section.props;
  const { heading, lead, actions } = heroWords(p, ctx);
  const hasImage = Boolean(p.image && ctx.media[p.image.mediaId]);
  const photo = (sizes: string, className: string) => <SiteImg ctx={ctx} image={p.image} sizes={sizes} eager className={className} />;
  const frame = { id: section.id, "data-node-id": section.id };
  const variant = section.variant === "full_image" && !hasImage ? "poster" : section.variant;

  const Layout = PAINTED_LAYOUTS[variant as keyof typeof PAINTED_LAYOUTS];
  if (Layout) return <Layout frame={frame} ctx={ctx} heading={heading} lead={lead} actions={actions} hasImage={hasImage} photo={photo} />;

  // The photo fills the window; the words stand on a panel of the page itself, set into its corner.
  if (variant === "full_image") {
    return (
      <section {...frame} className="relative isolate flex flex-col justify-end lg:min-h-[88svh]">
        <div className="h-[40svh] lg:absolute lg:inset-0 lg:-z-10 lg:h-auto">{photo("100vw", COVER)}</div>
        <div className="relative -mt-14 mr-5 bg-[var(--site-bg)] px-5 pt-7 pb-4 sm:mr-16 sm:px-8 lg:mt-24 lg:mr-0 lg:w-[min(52rem,64vw)] lg:pt-11 lg:pr-14 lg:pb-12 lg:pl-[max(2rem,calc(50vw-38rem))]">
          {heading("s-display")}
          <div className="mt-6 grid gap-7 sm:grid-cols-[1fr_auto] sm:gap-10">
            <div className="flex flex-col items-start gap-6">
              {lead}
              {actions}
            </div>
            <Facts ctx={ctx} className="s-muted max-w-[17rem]" />
          </div>
        </div>
      </section>
    );
  }

  // The photo on one side, the words on the other, and the facts on a painted strip under both.
  if (variant === "split") {
    return (
      <section {...frame}>
        <div className={cn(hasImage && "grid lg:min-h-[74svh] lg:grid-cols-[5fr_6fr]")}>
          {hasImage && <div className="relative max-lg:aspect-[4/3]">{photo("(min-width: 1024px) 46vw, 100vw", cn(COVER, "absolute inset-0"))}</div>}
          <div className={cn("flex flex-col justify-between gap-10 px-5 py-10 sm:px-8 lg:py-14", hasImage ? "lg:pr-[max(2rem,calc(50vw-38rem))] lg:pl-14" : "mx-auto max-w-7xl")}>
            {heading("s-display-half")}
            <div className="flex flex-col items-start gap-7">
              {lead}
              {actions}
            </div>
          </div>
        </div>
        <div className="s-surface">
          <Container>
            <Facts ctx={ctx} className="py-5 lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-12" />
          </Container>
        </div>
      </section>
    );
  }

  // The opening line across the window, the photo running off its left edge.
  if (variant === "poster") {
    return (
      <section {...frame} className="pt-7 sm:pt-12">
        <div className="px-5 sm:px-8">{heading("s-display")}</div>
        <div className={cn("mt-8 grid gap-x-12 gap-y-9 sm:mt-12", hasImage && "lg:grid-cols-[2fr_1fr]")}>
          {hasImage && <div className="aspect-[4/3] max-h-[72svh] w-full max-lg:order-2 sm:aspect-[16/9]">{photo("(min-width: 1024px) 66vw, 100vw", COVER)}</div>}
          <div className={cn("flex flex-col gap-9 px-5 pb-10 sm:px-8", hasImage && "lg:pl-0")}>
            <div className="flex flex-col items-start gap-7">
              {lead}
              {actions}
            </div>
            <Facts ctx={ctx} className="s-border border-t pt-5" />
          </div>
        </div>
      </section>
    );
  }

  // One field of the main color to every edge, with the photo in its far corner.
  if (variant === "block") {
    return (
      <section {...frame} className={cn("s-primary", hasImage && "lg:grid lg:min-h-[86svh] lg:grid-cols-[7fr_5fr]")}>
        <div className={cn("flex flex-col justify-between gap-10 px-5 py-10 sm:px-8 lg:py-14", hasImage ? "lg:pr-12 lg:pl-[max(2rem,calc(50vw-38rem))]" : "mx-auto max-w-7xl")}>
          {heading(hasImage ? "s-display-half" : "s-display")}
          <div className="flex flex-col items-start gap-7">
            {lead}
            {actions}
            <Facts ctx={ctx} className="s-border w-full border-t pt-5" />
          </div>
        </div>
        {hasImage && <div className="aspect-[4/3] lg:mt-28 lg:aspect-auto">{photo("(min-width: 1024px) 42vw, 100vw", cn(COVER, "lg:rounded-tl-[calc(var(--site-radius)*3)]"))}</div>}
      </section>
    );
  }

  // A wall painted in two colors, the photo hung across the line between them.
  if (variant === "framed") {
    return (
      <section {...frame}>
        <div className="s-surface pt-10 pb-8 sm:pt-14 sm:pb-12">
          <Container className="grid gap-x-12 gap-y-7 lg:grid-cols-[1fr_auto] lg:items-end">
            {heading("s-display")}
            <div className="flex flex-col items-start gap-6">
              <Facts ctx={ctx} className="max-w-[20rem]" />
              {actions}
            </div>
          </Container>
        </div>
        {hasImage && (
          <div className="relative isolate -mt-px">
            <div aria-hidden className="s-surface absolute inset-x-0 top-0 -z-10 h-1/2" />
            <div aria-hidden className="s-primary absolute inset-x-0 bottom-0 -z-10 h-[calc(50%+1px)]" />
            <Container>{photo("(min-width: 1280px) 1216px, 100vw", "s-reveal s-radius aspect-[4/3] max-h-[44svh] w-full object-cover sm:aspect-[21/9]")}</Container>
          </div>
        )}
        {(lead || hasImage) && (
          <div className="s-primary py-9 sm:py-12">
            <Container>{lead}</Container>
          </div>
        )}
      </section>
    );
  }

  // The price list is the opening screen; a photo, when there is one, runs under it.
  if (variant === "minimal") {
    const prices = firstPrices(ctx, 6);
    return (
      <section {...frame}>
        <Container className={cn("grid gap-x-16 gap-y-12 pt-10 pb-12 sm:pt-16 sm:pb-16", prices.length > 0 && "lg:grid-cols-[6fr_5fr]")}>
          <div className="flex flex-col items-start justify-between gap-10">
            {heading("s-display-half")}
            <div className="flex flex-col items-start gap-7">
              {lead}
              {actions}
              <Facts ctx={ctx} className="s-muted" />
            </div>
          </div>
          {prices.length > 0 && (
            <ul className="border-t-2 border-current lg:self-end">
              {prices.map((item) => (
                <li key={item.id} className="s-border border-b">
                  <a href={`#${item.section}`} className="flex items-baseline justify-between gap-6 py-4 text-lg hover:text-[var(--site-primary)] sm:text-xl">
                    <span className="min-w-0 break-words">{item.name}</span>
                    <span className="font-semibold whitespace-nowrap tabular-nums">{item.price}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Container>
        {hasImage && <div className="aspect-[4/3] max-h-[56svh] w-full sm:aspect-[21/9]">{photo("100vw", COVER)}</div>}
      </section>
    );
  }

  // centered: a title page in three columns around an upright photo.
  return (
    <section {...frame} className="pt-10 pb-12 sm:pt-14 sm:pb-16">
      <Container>
        <div className="mx-auto max-w-5xl text-center">{heading("s-display")}</div>
        <div className={cn("mt-9 grid gap-x-12 gap-y-9 sm:mt-12", hasImage ? "lg:grid-cols-[1fr_minmax(0,27rem)_1fr]" : "sm:grid-cols-2")}>
          <div className="flex flex-col items-start gap-7 max-lg:order-2">
            {lead}
            {actions}
          </div>
          {hasImage && <div className="s-radius aspect-[4/5] max-h-[68svh] w-full overflow-hidden max-lg:order-1 max-lg:aspect-[4/3]">{photo("(min-width: 1024px) 432px, 100vw", COVER)}</div>}
          <Facts ctx={ctx} className={cn("max-lg:order-3", hasImage && "lg:items-end lg:text-right")} />
        </div>
      </Container>
    </section>
  );
}
