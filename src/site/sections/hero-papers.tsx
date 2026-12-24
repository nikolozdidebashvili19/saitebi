import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

import { headline } from "../render-context";
import { Container, SiteImg } from "../ui";
import { COVER, EDGE_LEFT, Facts, firstPrices, galleryPhotos, type HeroParts } from "./hero-parts";

/** Opening screens made of paper: a ticket, a receipt, a postcard, snapshots. And two views with a shape of their own. */

/** A large ticket with a stub to tear off, where the hours, address and phone are. */
export function Pass({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const notch = "absolute size-9 rounded-full bg-[var(--site-surface)] sm:size-12";
  return (
    <section {...frame} className="s-surface overflow-x-clip px-3 py-4 sm:px-8 sm:py-9">
      <div className="mx-auto grid max-w-[92rem] lg:min-h-[76svh] lg:grid-cols-[1fr_24rem]">
        <div className={cn("s-primary grid overflow-hidden rounded-t-2xl lg:rounded-l-3xl lg:rounded-tr-none", hasImage && "lg:grid-cols-[6fr_4fr]")}>
          <div className="flex min-w-0 flex-col justify-between gap-10 px-6 py-9 sm:p-11">
            {heading("s-display-half")}
            <div className="flex flex-col items-start gap-7">
              {lead}
              {actions}
            </div>
          </div>
          {hasImage && <div className="relative max-lg:-order-1 max-lg:aspect-[16/10]">{photo("(min-width: 1024px) 30vw, 100vw", cn(COVER, "absolute inset-0"))}</div>}
        </div>
        <div className="s-accent relative flex flex-col justify-end rounded-b-2xl border-dashed border-[var(--site-surface)] px-6 py-9 max-lg:border-t-4 sm:p-11 lg:rounded-r-3xl lg:rounded-bl-none lg:border-l-4">
          <span aria-hidden className={cn(notch, "-top-5 -left-4 sm:-top-6 sm:-left-6 lg:-top-6 lg:-left-6.5")} />
          <span aria-hidden className={cn(notch, "-top-5 -right-4 sm:-top-6 sm:-right-6 lg:top-auto lg:right-auto lg:-bottom-6 lg:-left-6.5")} />
          <Facts ctx={ctx} className="gap-5 text-lg" />
        </div>
      </div>
    </section>
  );
}

/** A long receipt with the first prices, hanging over the photo. */
export function Receipt({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const prices = firstPrices(ctx, 7);
  // On a dark site the paper is the bright part and the wall stays dark.
  const dark = ctx.content.theme.mode === "dark";
  return (
    <section {...frame} className="lg:grid lg:min-h-[88svh] lg:grid-cols-2">
      <div className={cn(dark ? "s-surface" : "s-primary", "flex flex-col justify-between gap-12 px-5 py-10 sm:px-8 lg:py-14 lg:pr-12", EDGE_LEFT)}>
        {heading("s-display-half")}
        <div className="flex flex-col items-start gap-7">
          {lead}
          {actions}
        </div>
      </div>
      <div className="relative isolate flex justify-center bg-[var(--site-accent)] px-5 pb-12 sm:px-8 lg:pb-16">
        {hasImage && <div className="absolute inset-0 -z-10">{photo("(min-width: 1024px) 50vw, 100vw", COVER)}</div>}
        <div className={cn("s-receipt w-full max-w-[25rem] self-start px-6 pt-9 pb-14 sm:px-8 lg:pt-12", dark ? "s-primary" : "bg-[var(--site-bg)]")}>
          <p className="s-heading text-center text-2xl break-words sm:text-3xl">{headline(ctx.content.theme, ctx.businessName)}</p>
          {prices.length > 0 && (
            <ul className="mt-7 border-y-2 border-dashed border-current py-3">
              {prices.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.section}`} className="flex items-baseline justify-between gap-5 py-2 text-lg hover:underline">
                    <span className="min-w-0 break-words">{item.name}</span>
                    <span className="font-semibold whitespace-nowrap tabular-nums">{item.price}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <Facts ctx={ctx} className="mt-6 items-center text-center" />
        </div>
      </div>
    </section>
  );
}

/** A postcard with an airmail edge: the view on one half, the address written on the other. */
export function Postcard({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const [stamp] = galleryPhotos(ctx, 1);
  return (
    <section {...frame} className="s-surface px-3 py-4 sm:px-8 sm:py-10">
      <div className="s-airmail mx-auto max-w-[88rem] p-2.5 sm:p-4">
        <div className={cn("grid bg-[var(--site-bg)] p-3 sm:p-5", hasImage && "lg:min-h-[74svh] lg:grid-cols-2")}>
          {hasImage && <div className="relative max-lg:aspect-[4/3]">{photo("(min-width: 1024px) 45vw, 100vw", cn(COVER, "absolute inset-0"))}</div>}
          <div className="flex min-w-0 flex-col justify-between gap-9 px-2 pt-7 pb-3 sm:px-8 sm:py-8 lg:pl-12">
            <div className="flex items-start justify-between gap-6">
              {heading("s-display-half", "min-w-0 flex-1")}
              {stamp && (
                <div className="s-stamp hidden w-28 shrink-0 bg-[var(--site-surface)] p-2.5 sm:block xl:w-36">
                  <SiteImg ctx={ctx} image={stamp} sizes="144px" className="aspect-[3/4] w-full object-cover" />
                </div>
              )}
            </div>
            <div className="grid gap-x-10 gap-y-8 xl:grid-cols-2 xl:items-end">
              <div className="flex flex-col items-start gap-6">
                {lead}
                {actions}
              </div>
              <Facts ctx={ctx} className="s-lines gap-0 text-lg" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const TILT = ["-rotate-3 lg:translate-y-4", "rotate-2 -translate-y-2", "-rotate-1 lg:translate-y-8", "rotate-3"];

/** Snapshots lying on a colored table. */
export function Snapshots({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const more = galleryPhotos(ctx, hasImage ? 3 : 4);
  const count = more.length + Number(hasImage);
  const print = (i: number) => cn("bg-[var(--site-bg)] p-2 pb-7 shadow-[0_10px_24px_-10px_rgb(0_0_0/0.35)] sm:p-3 sm:pb-11", TILT[i % 4], count === 1 ? "w-[min(86vw,46rem)]" : count === 2 ? "w-[46%] max-w-[34rem]" : "max-sm:w-[calc(50%-0.5rem)] sm:flex-1");
  const face = cn("w-full object-cover", count === 1 ? "aspect-[16/10]" : "aspect-square");
  return (
    <section {...frame} className="s-accent overflow-hidden pt-10 sm:pt-14">
      <Container>
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 text-center">
          {heading("s-display")}
          {lead}
          <div className="[&>div]:justify-center">{actions}</div>
        </div>
      </Container>
      {count > 0 && (
        <div className="mx-auto mt-10 flex max-w-[90rem] flex-wrap justify-center gap-3 px-5 pb-14 sm:mt-12 sm:flex-nowrap sm:gap-5 sm:px-10 lg:pb-20">
          {hasImage && <div className={print(0)}>{photo("(min-width: 640px) 30vw, 50vw", cn("s-reveal", face))}</div>}
          {more.map((image, i) => (
            <div key={image.mediaId} className={print(i + Number(hasImage))}>
              <SiteImg ctx={ctx} image={image} sizes="(min-width: 640px) 30vw, 50vw" className={face} />
            </div>
          ))}
        </div>
      )}
      <div className={cn("s-primary", count === 0 && "mt-12")}>
        <Container>
          <Facts ctx={ctx} className="py-5 lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-12" />
        </Container>
      </div>
    </section>
  );
}

/** The view, with two painted mountain ranges rising in front of it. */
export function Ridge({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className="s-primary">
      <div className="relative h-[62vw] max-h-[60svh] min-h-64 overflow-hidden bg-[color-mix(in_oklab,var(--site-accent)_45%,var(--site-bg))]">
        {hasImage && photo("100vw", cn(COVER, "absolute inset-0"))}
        <svg aria-hidden viewBox="0 0 1440 260" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-[46%] w-full">
          <path fill="var(--site-accent)" d="M0 260V150l96-42 74 34 128-92 88 60 60-26 142 98 126-66 92 40 150-118 104 84 72-30 118 70 98-44 92 52v70z" />
          <path fill="var(--site-primary)" d="M0 260v-46l138-48 92 32 118-44 170 62 128-30 146 40 150-66 126 58 112-34 130 48 130-22v50z" />
        </svg>
      </div>
      <Container className="grid gap-x-16 gap-y-8 pt-4 pb-12 sm:pb-16 lg:grid-cols-[7fr_5fr] lg:items-end">
        {heading("s-display")}
        <div className="flex flex-col items-start gap-7">
          {lead}
          {actions}
        </div>
        <Facts ctx={ctx} className="s-border border-t pt-5 lg:col-span-2 lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-12" />
      </Container>
    </section>
  );
}

/** Round photos and painted circles floating beside the words. */
export function Bubbles({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const [second] = galleryPhotos(ctx, 1);
  const circle = "absolute aspect-square rounded-full";
  return (
    <section {...frame} className="overflow-hidden lg:grid lg:min-h-[86svh] lg:grid-cols-2 lg:items-center">
      <div className={cn("flex flex-col gap-8 px-5 pt-9 pb-6 sm:px-8 lg:py-14 lg:pr-6", EDGE_LEFT)}>
        {heading("s-display-half")}
        {lead}
        {actions}
        <Facts ctx={ctx} className="s-surface rounded-[2rem] p-6 sm:p-7" />
      </div>
      <div className="relative mx-auto aspect-square w-full max-w-[34rem] lg:max-w-[84svh]">
        <div className={cn(circle, "right-[4%] bottom-[8%] w-[74%] overflow-hidden bg-[var(--site-surface)]")}>{hasImage && photo("(min-width: 1024px) 40vw, 80vw", COVER)}</div>
        <div aria-hidden className={cn(circle, "top-[3%] right-[7%] w-[23%] bg-[var(--site-accent)]")} />
        <div className={cn(circle, "top-[5%] left-[4%] w-[37%] overflow-hidden border-8 border-[var(--site-bg)] bg-[var(--site-primary)]")}>
          {second && <SiteImg ctx={ctx} image={second} sizes="(min-width: 1024px) 18vw, 40vw" className="size-full object-cover" />}
        </div>
        <div aria-hidden className={cn(circle, "bottom-[5%] left-[9%] w-[20%] bg-[var(--site-primary)]")} />
        <div aria-hidden className={cn(circle, "bottom-[31%] left-[3%] w-[9%] bg-[var(--site-accent)]")} />
        <div aria-hidden className={cn(circle, "top-[2%] left-[48%] w-[8%] bg-[var(--site-primary)]")} />
      </div>
    </section>
  );
}

/** The name down the side of the page, like the spine of a book. */
export function Spine({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const name = headline({ fonts: { heading: "poster_sans", body: "sans" } }, ctx.businessName);
  return (
    <section {...frame} className={cn("grid grid-cols-[auto_1fr]", hasImage && "lg:grid-cols-[auto_1fr_27rem]")}>
      <div aria-hidden className="s-primary flex h-[118vw] items-center justify-center overflow-hidden px-[2vw] lg:h-[88svh] lg:px-5">
        <p className="s-spine s-heading whitespace-nowrap" style={{ "--letters": Math.max(name.length, 6) } as CSSProperties}>
          {name}
        </p>
      </div>
      {hasImage && <div className="h-[118vw] min-w-0 lg:h-[88svh]">{photo("(min-width: 1024px) 60vw, 80vw", COVER)}</div>}
      <div className={cn("flex min-w-0 flex-col justify-between gap-9 px-5 py-9 sm:px-8", hasImage ? "max-lg:col-span-2" : "max-w-5xl max-sm:px-3 lg:p-14")}>
        {heading("s-title")}
        <div className="flex flex-col items-start gap-7">
          {lead}
          {actions}
          <Facts ctx={ctx} className="w-full border-t-2 border-current pt-5" />
        </div>
      </div>
    </section>
  );
}

