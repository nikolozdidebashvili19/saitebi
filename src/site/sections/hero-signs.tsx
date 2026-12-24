import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { closesNextDay, isAllDay } from "@/lib/working-hours";
import { Medallion, PatternFill, Trim } from "../patterns";
import { headline, phoneDigits } from "../render-context";
import { OCTAGRAM, STRIPS, swatchColor } from "../theme";
import { Container, SiteImg } from "../ui";
import { COVER, EDGE_LEFT, Facts, firstPrices, galleryPhotos, type HeroParts } from "./hero-parts";

/** Opening screens built from the signs and objects of a trade: a color chart, a pole, a number plate. */

/** A color chart: the services on cards of paint, fanned out beside the photo. */
export function Swatches({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const prices = firstPrices(ctx, 5);
  return (
    <section {...frame} className="overflow-hidden pt-8 sm:pt-14">
      <Container className="grid gap-x-16 gap-y-7 lg:grid-cols-[7fr_5fr] lg:items-end">
        {heading("s-display")}
        <div className="flex flex-col items-start gap-6">
          {lead}
          {actions}
        </div>
      </Container>
      <div className="mt-9 flex items-end gap-2 px-5 max-lg:flex-wrap sm:mt-12 sm:gap-3 sm:px-8">
        {hasImage && <div className="s-radius h-[52vw] max-h-[30rem] w-full overflow-hidden lg:h-[27rem] lg:not-only:w-[34%] lg:shrink-0">{photo("(min-width: 1024px) 34vw, 100vw", COVER)}</div>}
        {prices.map((item, i) => (
          <a
            key={item.id}
            href={`#${item.section}`}
            className="s-swatch s-border s-radius flex min-w-0 flex-1 basis-[40%] flex-col overflow-hidden border bg-[var(--site-bg)] max-lg:h-52 sm:basis-[30%] lg:basis-0"
            style={{ "--h": `${27 - (i % 3) * 3.5}rem` } as CSSProperties}
          >
            <span className="flex-1" style={{ background: swatchColor(i, prices.length) }} />
            <span className="flex min-h-23 flex-col justify-between gap-2 px-3 py-3 sm:px-4">
              <span className="line-clamp-2 text-[0.95rem] leading-tight font-medium break-words">{item.name}</span>
              <span className="s-heading text-xl whitespace-nowrap tabular-nums">{item.price}</span>
            </span>
          </a>
        ))}
      </div>
      <div className="s-surface mt-9 sm:mt-12">
        <Container>
          <Facts ctx={ctx} className="py-5 lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-12" />
        </Container>
      </div>
    </section>
  );
}

/** The tiled front of a bath house, the photo in a star-shaped opening. */
export function Mosaic({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className="lg:grid lg:min-h-[88svh] lg:grid-cols-2">
      <div className="relative flex items-center justify-center overflow-hidden max-lg:h-[92vw] max-lg:max-h-[32rem] lg:order-2">
        <PatternFill name="mosaic" scale={1.5} />
        {hasImage && (
          <div className="relative aspect-square w-[82%] max-w-[78svh] lg:w-[88%]">
            <div className="absolute inset-0 bg-[var(--site-bg)]" style={OCTAGRAM} />
            <div className="absolute inset-[3.5%]" style={OCTAGRAM}>
              {photo("(min-width: 1024px) 45vw, 90vw", COVER)}
            </div>
          </div>
        )}
      </div>
      <div className={cn("flex flex-col justify-center gap-8 px-5 py-11 sm:px-8 lg:pr-14", EDGE_LEFT)}>
        {heading("s-display-half")}
        {lead}
        {actions}
        <Facts ctx={ctx} className="s-border border-t pt-6" />
      </div>
    </section>
  );
}

/** The turning pole at a barber's door, from the top of the screen to the bottom. */
export function Pole({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className={cn("grid grid-cols-[3.25rem_1fr] sm:grid-cols-[5.5rem_1fr] lg:min-h-[86svh]", hasImage && "lg:grid-cols-[7.5rem_1fr_41%]")}>
      <div aria-hidden className="flex flex-col bg-[var(--site-surface)] px-2 sm:px-3.5 lg:px-5">
        <span className="h-10 rounded-b-lg bg-[var(--site-text)] sm:h-16" />
        <span className="s-pole flex-1" />
        <span className="h-10 rounded-t-lg bg-[var(--site-text)] sm:h-16" />
      </div>
      <div className="flex min-w-0 flex-col justify-between gap-10 px-5 py-9 sm:px-10 lg:py-14 lg:pr-12 lg:pl-14">
        {heading(hasImage ? "s-display-half" : "s-display")}
        <div className="flex flex-col items-start gap-7">
          {lead}
          {actions}
          <Facts ctx={ctx} className="w-full border-t-2 border-current pt-5" />
        </div>
      </div>
      {hasImage && <div className="max-lg:col-span-2 max-lg:aspect-[4/3]">{photo("(min-width: 1024px) 41vw, 100vw", COVER)}</div>}
    </section>
  );
}

/** The opening hours as the main picture: a bar for every day of the week. */
export function Week({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const days = [...(ctx.info.workingHours ?? [])]
    .sort((a, b) => a.day - b.day)
    .map((h) => {
      const from = minutes(h.open ?? "00:00");
      // Closing after midnight belongs to the same day.
      return { ...h, from, to: minutes(h.close ?? "00:00") + (closesNextDay(h) ? 1440 : 0) };
    });
  const open = days.filter((d) => !d.closed);
  const start = Math.min(...open.map((d) => d.from));
  const length = Math.max(...open.map((d) => d.to)) - start;
  return (
    <section {...frame} className={cn(hasImage && "lg:grid lg:min-h-[86svh] lg:grid-cols-[6fr_5fr]")}>
      <div className={cn("flex flex-col justify-center gap-8 px-5 py-10 sm:px-8 lg:py-14 lg:pr-14", hasImage ? EDGE_LEFT : "mx-auto max-w-7xl")}>
        {heading("s-display-half")}
        {lead}
        {actions}
        <Facts ctx={ctx} hours={open.length === 0} className="s-border border-t pt-5 sm:flex-row sm:flex-wrap sm:justify-between sm:gap-x-10" />
      </div>
      <div className="s-primary flex flex-col">
        {hasImage && <div className="relative h-[52vw] lg:h-auto lg:min-h-[38svh] lg:flex-1">{photo("(min-width: 1024px) 46vw, 100vw", cn(COVER, "absolute inset-0"))}</div>}
        {open.length > 0 && (
          <dl className="flex flex-col gap-1.5 px-5 py-7 sm:px-8 lg:py-9">
            {days.map((d) => (
              <div key={d.day} className="grid grid-cols-[6.75rem_1fr] items-center gap-3">
                <dt>{ctx.t.calendar.weekdays[d.day]}</dt>
                <dd className="relative h-9 bg-[color-mix(in_srgb,var(--site-primary-text)_12%,var(--site-primary))]">
                  {d.closed ? (
                    <span className="flex h-full items-center px-3 text-[0.95rem]">{ctx.t.site.closed}</span>
                  ) : (
                    <span
                      className="s-accent absolute inset-y-0 flex items-center justify-between gap-2 px-3 font-semibold whitespace-nowrap tabular-nums"
                      style={{ left: `${Math.min(((d.from - start) / length) * 100, 45)}%`, right: `${Math.min(((start + length - d.to) / length) * 100, 45)}%` }}
                    >
                      {isAllDay(d) ? (
                        ctx.t.site.allDay
                      ) : (
                        <>
                          <span>{d.open}</span>
                          <span>{d.close}</span>
                        </>
                      )}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}

/** One photo seen through tall slots of different heights, two of them painted. */
export function Panels({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className={cn("s-surface overflow-hidden", hasImage && "lg:grid lg:min-h-[88svh] lg:grid-cols-[1fr_54%]")}>
      <div className={cn("flex flex-col justify-center gap-8 px-5 py-10 sm:px-8 lg:py-16 lg:pr-10", hasImage ? EDGE_LEFT : "mx-auto max-w-7xl")}>
        {heading(hasImage ? "s-display-half" : "s-display")}
        {lead}
        {actions}
        <Facts ctx={ctx} className="border-t-2 border-current pt-5" />
      </div>
      {hasImage && (
        <div className="relative max-lg:h-[96vw] max-lg:max-h-[36rem]">
          <div aria-hidden className="absolute top-0 left-[19.5%] h-[11%] w-[17.5%] bg-[var(--site-primary)]" />
          <div aria-hidden className="absolute bottom-0 left-[39%] h-[13%] w-[17.5%] bg-[var(--site-accent)]" />
          <div aria-hidden className="absolute top-0 left-[58.5%] h-[7%] w-[17.5%] bg-[var(--site-accent)]" />
          <div aria-hidden className="absolute bottom-0 left-[78%] h-[21%] w-[22%] bg-[var(--site-primary)]" />
          <div className="absolute inset-0" style={STRIPS}>
            {photo("(min-width: 1024px) 54vw, 100vw", COVER)}
          </div>
        </div>
      )}
    </section>
  );
}

/** A blue tablecloth seen from above: its border, and a ring of flowers around the photo in the middle. */
export function Cloth({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className="s-primary overflow-hidden">
      <Trim name="cloth" />
      <div className={cn(hasImage && "lg:grid lg:min-h-[calc(88svh-9rem)] lg:grid-cols-2 lg:items-center")}>
        <div className={cn("flex flex-col gap-8 px-5 py-10 sm:px-8 lg:pr-8", hasImage ? EDGE_LEFT : "mx-auto max-w-7xl")}>
          {heading("s-display-half")}
          {lead}
          {actions}
          <Facts ctx={ctx} className="s-border border-t pt-5" />
        </div>
        {hasImage && (
          <div className="relative mx-auto mb-10 aspect-square w-[min(92%,36rem)] lg:my-8 lg:w-[min(94%,78svh)]">
            <Medallion className="absolute inset-0 size-full" />
            <div className="absolute inset-[15%] overflow-hidden rounded-full">{photo("(min-width: 1024px) 36vw, 70vw", COVER)}</div>
          </div>
        )}
      </div>
      <Trim name="cloth" />
    </section>
  );
}

/** A cellar's stamp: the name written around the photo. */
export function Seal({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const name = headline({ fonts: { heading: "caps_serif", body: "sans" } }, ctx.businessName);
  // A short name goes around twice.
  const ring = Array.from({ length: name.length > 16 ? 1 : 2 }, () => `${name} · `).join("");
  return (
    <section {...frame} className="overflow-hidden lg:grid lg:min-h-[88svh] lg:grid-cols-[1fr_1fr]">
      <div className="s-surface relative flex items-center justify-center py-9 lg:py-6">
        <div className="relative aspect-square w-[min(84vw,30rem)] lg:w-[min(88%,80svh)]">
          <svg aria-hidden viewBox="0 0 400 400" className="absolute inset-0 size-full text-[var(--site-primary)]" fill="none" stroke="currentColor">
            <circle cx="200" cy="200" r="197" strokeWidth="3" />
            <circle cx="200" cy="200" r="190" strokeWidth="1" />
            <circle cx="200" cy="200" r="143" strokeWidth="1" />
            <path id={`${frame.id}-ring`} d="M200 200m0 155a155 155 0 1 1 .1 0" stroke="none" />
            <text className="s-heading" fill="currentColor" stroke="none" fontSize="29">
              <textPath href={`#${frame.id}-ring`} textLength="966" lengthAdjust="spacing">
                {ring}
              </textPath>
            </text>
          </svg>
          <div className="absolute inset-[16%] overflow-hidden rounded-full bg-[var(--site-primary)]">
            {hasImage ? photo("(min-width: 1024px) 34vw, 60vw", COVER) : <PatternFill name="vine" scale={1.3} />}
          </div>
        </div>
      </div>
      <div className="flex flex-col justify-center gap-8 px-5 py-11 sm:px-8 lg:py-14 lg:pr-[max(2rem,calc(50vw-38rem))] lg:pl-16">
        {heading("s-display-half")}
        {lead}
        {actions}
        <Facts ctx={ctx} className="s-border border-t pt-6" />
      </div>
    </section>
  );
}

/** The phone number on a Georgian number plate, as wide as the page. */
export function NumberPlate({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const digits = ctx.info.phone ? phoneDigits(ctx.info.phone) : "";
  const local = digits.startsWith("995") && digits.length === 12 ? digits.slice(3).replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, "$1 $2 $3 $4") : ctx.info.phone;
  const plate = local || headline({ fonts: { heading: "poster_sans", body: "sans" } }, ctx.businessName);
  const face = (
    <span className="flex items-stretch overflow-hidden rounded-[clamp(0.6rem,1.6vw,1.4rem)] border-[clamp(3px,0.5vw,7px)] border-[var(--site-text)] bg-[var(--site-bg)] text-[var(--site-text)]">
      <span className="s-accent flex w-[9%] min-w-9 items-end justify-center pb-[1.5%] text-[clamp(0.8rem,1.7vw,1.5rem)] leading-tight font-bold tabular-nums">{local && digits.length === 12 ? "+995" : ""}</span>
      <span className="s-fit flex-1">
        <span className="block py-[2%] text-center font-extrabold whitespace-nowrap tabular-nums" style={{ fontSize: `min(calc(96cqi / ${plate.length * (local ? 0.56 : 0.85)}), 11rem)`, fontStretch: "80%", lineHeight: 1.12 }}>
          {plate}
        </span>
      </span>
    </span>
  );
  return (
    <section {...frame}>
      <div className="s-primary">
        <Container className="grid gap-x-16 gap-y-7 pt-10 pb-9 sm:pt-14 sm:pb-12 lg:grid-cols-[7fr_5fr] lg:items-end">
          {heading("s-display-half")}
          <div className="flex flex-col items-start gap-6">
            {lead}
            {actions}
          </div>
        </Container>
      </div>
      <div className="relative isolate">
        <div aria-hidden className="s-primary absolute inset-x-0 top-0 -z-10 h-1/2" />
        <Container>
          {ctx.info.phone ? (
            <a href={`tel:+${digits}`} className="block" aria-label={ctx.info.phone}>
              {face}
            </a>
          ) : (
            face
          )}
        </Container>
      </div>
      <Container className={cn("grid gap-x-12 gap-y-8 pt-8 pb-12 sm:pt-12", hasImage && "lg:grid-cols-[1fr_2fr]")}>
        <Facts ctx={ctx} phone={false} className="text-lg" />
        {hasImage && <div className="s-radius aspect-[4/3] max-h-[62svh] w-full overflow-hidden only:col-span-full max-lg:-order-1 sm:aspect-[2/1]">{photo("(min-width: 1024px) 60vw, 100vw", COVER)}</div>}
      </Container>
    </section>
  );
}

/** A roll of film across the screen, the owner's photos in its frames. */
export function Film({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const more = galleryPhotos(ctx, 5);
  const shot = "h-[58vw] max-h-[50svh] shrink-0 overflow-hidden rounded-sm";
  return (
    <section {...frame} className="pt-6 sm:pt-9">
      {(hasImage || more.length > 0) && (
        <div className="s-surface">
          <Trim name="film" />
          <div className="flex gap-3 overflow-x-auto pl-5 [scrollbar-width:none] sm:pl-8" tabIndex={0} role="group" aria-label={ctx.businessName}>
            {hasImage && <div className={cn(shot, "aspect-[3/2]")}>{photo("(min-width: 1024px) 60vw, 90vw", COVER)}</div>}
            {more.map((image, i) => (
              <div key={image.mediaId} className={cn(shot, i % 2 ? "aspect-[3/2]" : "aspect-[4/5]")}>
                <SiteImg ctx={ctx} image={image} sizes="(min-width: 1024px) 40vw, 80vw" className="size-full object-cover" />
              </div>
            ))}
          </div>
          <Trim name="film" />
        </div>
      )}
      <Container className="grid gap-x-16 gap-y-8 py-10 sm:py-14 lg:grid-cols-[7fr_4fr]">
        {heading("s-display")}
        <div className="flex flex-col items-start gap-7">
          {lead}
          {actions}
          <Facts ctx={ctx} className="s-muted" />
        </div>
      </Container>
    </section>
  );
}

