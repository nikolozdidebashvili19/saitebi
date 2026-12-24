import { cn } from "@/lib/cn";
import { PatternFill, Trim } from "../patterns";
import { headline, text } from "../render-context";
import { IRIS_BLADES, SMILE } from "../theme";
import { Container, SiteImg } from "../ui";
import { COVER, EDGE_LEFT, Facts, firstPrices, galleryPhotos, type HeroParts } from "./hero-parts";

/** Opening screens that are each one large object of the trade: a carved post, a roller shutter, a loaded barbell. */

/** The carved post of an old Georgian house between the photo and the menu. */
export function Pillar({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const prices = firstPrices(ctx, 5);
  return (
    <section {...frame} className={cn("s-primary", hasImage && "lg:grid lg:min-h-[86svh] lg:grid-cols-[1fr_auto_1fr]")}>
      {hasImage ? (
        <>
          <div className="relative h-[82vw] max-h-[60svh] overflow-hidden lg:h-auto lg:max-h-none">
            {photo("(min-width: 1024px) 50vw, 100vw", cn(COVER, "absolute inset-0"))}
          </div>
          <Trim name="braid" scale={0.75} className="lg:hidden" />
          <div aria-hidden className="relative w-16 overflow-hidden max-lg:hidden">
            <PatternFill name="braid" upright />
          </div>
        </>
      ) : (
        <Trim name="braid" />
      )}
      <div className={cn("flex flex-col justify-center gap-8 px-5 py-12 sm:px-8 lg:py-14", hasImage ? "lg:pr-[max(2rem,calc(50vw-38rem))] lg:pl-14" : "mx-auto max-w-4xl lg:py-24")}>
        {heading("s-display-half")}
        {lead}
        {prices.length > 0 && (
          <ul>
            {prices.map((item) => (
              <li key={item.id}>
                <a href={`#${item.section}`} className="flex items-baseline gap-3 py-2 text-lg hover:text-[var(--site-accent)]">
                  <span className="min-w-0 break-words">{item.name}</span>
                  <span aria-hidden className="min-w-6 flex-1 border-b border-dotted border-[var(--site-accent)]" />
                  <span className="whitespace-nowrap text-[var(--site-accent)] tabular-nums">{item.price}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        {actions}
        <Facts ctx={ctx} className="s-border border-t pt-5" />
      </div>
    </section>
  );
}

/** A steel roller shutter with the words painted on it, raised over the workshop. */
export function Shutter({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className="bg-[var(--site-bg)] sm:px-6">
      <div className="border-x-8 border-[var(--site-border)] sm:border-x-[1.1rem]">
        <div className="s-slats px-4 pt-10 pb-10 sm:px-10 sm:pt-14 sm:pb-12">
          <div className="mx-auto max-w-7xl">
            <div className="text-[var(--site-primary)]">{heading("s-display")}</div>
            <div className="mt-8 grid gap-x-14 gap-y-7 lg:grid-cols-[7fr_5fr] lg:items-end">
              {lead}
              <div className="lg:justify-self-end">{actions}</div>
            </div>
          </div>
        </div>
        <Trim name="hazard" />
        {hasImage && (
          <div className="relative h-[62vw] max-h-[54svh] min-h-64 overflow-hidden">
            {photo("100vw", "size-full object-cover")}
            <div aria-hidden className="s-slats s-shutter absolute inset-0" />
          </div>
        )}
        <div className="s-primary px-4 sm:px-10">
          <Facts ctx={ctx} className="mx-auto max-w-7xl py-5 font-medium lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-12" />
        </div>
      </div>
    </section>
  );
}

/** Where each fold of the satin hangs from, and where it ends. */
const FOLDS = [[690, 560], [765, 690], [860, 800], [930, 930], [1030, 1035], [1100, 1165], [1215, 1270], [1310, 1375]];

/** Two oval mirrors in thin frames, before folds of satin. */
export function Mirror({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const second = galleryPhotos(ctx, 1)[0];
  return (
    <section {...frame} className="relative isolate overflow-hidden">
      <svg aria-hidden viewBox="0 0 1440 900" preserveAspectRatio="none" className="absolute inset-0 -z-10 size-full">
        <linearGradient id="satin">
          <stop offset="0" stopColor="color-mix(in srgb, var(--site-accent) 75%, var(--site-surface))" />
          <stop offset="0.35" stopColor="var(--site-surface)" />
          <stop offset="0.6" stopColor="color-mix(in srgb, var(--site-surface) 60%, var(--site-bg))" />
          <stop offset="1" stopColor="color-mix(in srgb, var(--site-accent) 45%, var(--site-surface))" />
        </linearGradient>
        {FOLDS.map(([top, bottom]) => (
          <path key={top} fill="url(#satin)" d={`M${top} 0C${top - 30} 300 ${bottom + 70} 520 ${bottom} 900H1440V0z`} />
        ))}
      </svg>
      <div className="mx-auto grid max-w-[90rem] gap-x-10 gap-y-14 pt-10 pb-14 lg:min-h-[88svh] lg:grid-cols-[11fr_10fr] lg:items-center lg:py-14">
        <div className={cn("flex flex-col items-start gap-8 px-5 sm:px-8", EDGE_LEFT)}>
          {heading("s-display")}
          {lead}
          {actions}
          <Facts ctx={ctx} />
        </div>
        {hasImage && (
          <div className="relative mx-auto aspect-[4/5] w-[78vw] max-w-[29rem] lg:w-full lg:max-w-[min(33rem,66svh)]">
            <div className="absolute inset-0 rounded-[50%] border border-[var(--site-primary)] p-3 sm:p-4">{photo("(min-width: 1024px) 36vw, 78vw", cn(COVER, "rounded-[50%]"))}</div>
            {second && (
              <div className="absolute -bottom-[4%] -left-[9%] aspect-[4/5] w-[37%] rounded-[50%] border border-[var(--site-primary)] bg-[var(--site-bg)] p-2">
                <SiteImg ctx={ctx} image={second} sizes="(min-width: 1024px) 13vw, 30vw" className="size-full rounded-[50%] object-cover" />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** Weight plates seen from the side, from the collar to the sleeve. */
const PLATES = ["h-[96%] w-7 bg-[var(--site-primary)] sm:w-16", "h-[96%] w-5 bg-[var(--site-bg)] sm:w-12", "h-[68%] w-4 bg-[var(--site-primary)] sm:w-9", "h-[42%] w-3 bg-[var(--site-bg)] sm:w-6"];

/** A loaded bar across the whole screen, the photo between its plates. */
export function Barbell({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const load = (className: string) => (
    <div aria-hidden className={cn("relative flex h-full shrink-0 items-center gap-0.5 sm:gap-1", className)}>
      {PLATES.map((plate) => (
        <span key={plate} className={cn("rounded-md sm:rounded-xl", plate)} />
      ))}
      <span className="h-[15%] w-2.5 rounded-sm bg-[var(--site-text)] sm:w-5" />
    </div>
  );
  return (
    <section {...frame} className="s-accent overflow-hidden pt-8 pb-10 sm:pt-12 sm:pb-12">
      <div className="px-5 sm:px-8">{heading("s-display", "text-center")}</div>
      <div className="relative mt-8 flex h-[56vw] max-h-[52svh] min-h-60 items-center justify-center sm:mt-10">
        <span aria-hidden className="absolute inset-x-0 h-2.5 bg-[var(--site-text)] sm:h-4" />
        {load("flex-row-reverse")}
        <div className={cn("relative mx-1 h-full sm:mx-2", hasImage ? "w-[52vw] max-w-[50rem]" : "w-[24vw]")}>{hasImage && photo("(min-width: 640px) 800px, 56vw", COVER)}</div>
        {load("")}
      </div>
      <Container className="mt-9 grid gap-x-12 gap-y-7 sm:mt-11 lg:grid-cols-[5fr_4fr_auto] lg:items-start">
        {lead}
        <Facts ctx={ctx} />
        {actions}
      </Container>
    </section>
  );
}

/** A tortoiseshell comb as tall as the screen, its teeth running into the photo. */
export function Comb({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className="overflow-hidden lg:grid lg:min-h-[88svh] lg:grid-cols-[1fr_54%]">
      <div className={cn("flex flex-col justify-between gap-10 px-5 py-9 sm:px-8 lg:py-14 lg:pr-12", EDGE_LEFT)}>
        {heading("s-display-half")}
        <div className="flex flex-col items-start gap-7">
          {lead}
          {actions}
          <Facts ctx={ctx} className="w-full border-t-2 border-current pt-5" />
        </div>
      </div>
      <div className={cn("s-surface relative max-lg:max-h-[38rem]", hasImage ? "max-lg:h-[104vw]" : "max-lg:h-52")}>
        {hasImage && photo("(min-width: 1024px) 54vw, 100vw", cn(COVER, "absolute inset-0"))}
        <div aria-hidden className="s-shell s-comb-down absolute inset-x-0 top-0 h-44 lg:hidden" />
        <div aria-hidden className="s-shell s-comb absolute inset-y-0 left-0 w-80 max-lg:hidden xl:w-96" />
      </div>
    </section>
  );
}

/** A paper cup as tall as the screen: the photo printed on it, the name on its sleeve. */
export function Cup({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const name = headline(ctx.content.theme, ctx.businessName);
  return (
    <section {...frame} className="s-accent overflow-hidden">
      <div className="lg:grid lg:min-h-[80svh] lg:grid-cols-[1fr_46%]">
        <div className={cn("flex flex-col justify-center gap-8 px-5 pt-10 pb-12 sm:px-8 lg:py-14 lg:pr-6", EDGE_LEFT)}>
          {heading("s-display")}
          {lead}
          {actions}
        </div>
        <div className="mx-auto flex w-[74vw] max-w-[27rem] flex-col items-center lg:w-full lg:max-w-[min(31rem,60svh)] lg:self-end">
          <div aria-hidden className="h-7 w-[78%] rounded-t-2xl bg-[var(--site-text)] sm:h-10" />
          <div aria-hidden className="h-8 w-full rounded-lg bg-[var(--site-text)] sm:h-11" />
          <div className="s-panel relative aspect-[9/10] w-[94%] bg-[var(--site-bg)] [clip-path:polygon(0_0,100%_0,89%_100%,11%_100%)]">
            {hasImage && photo("(min-width: 1024px) 31rem, 74vw", cn(COVER, "absolute inset-0"))}
            <div className="s-primary absolute inset-x-0 top-[44%] flex h-[30%] items-center px-[13%]">
              <p className="s-heading line-clamp-2 w-full text-center leading-tight break-words" style={{ fontSize: `min(2.6rem, calc(60vw / ${Math.max(6, ...name.split(/\s+/).map((w) => w.length)) * 0.72}))` }}>
                {name}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="s-primary">
        <Container>
          <Facts ctx={ctx} className="py-5 lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-12" />
        </Container>
      </div>
    </section>
  );
}

/** The view from a carved wooden balcony of old Tbilisi. */
export function Balcony({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame}>
      <div className="relative h-[88vw] max-h-[46svh] min-h-72 overflow-hidden bg-[color-mix(in_srgb,var(--site-accent)_40%,var(--site-bg))]">
        {hasImage && photo("100vw", cn(COVER, "absolute inset-0"))}
        <div aria-hidden className="s-balcony-arches absolute inset-0" />
        <div aria-hidden className="s-balcony-rail absolute inset-x-0 bottom-0 h-20 sm:h-28" />
      </div>
      <Container className="grid gap-x-16 gap-y-8 pt-9 pb-12 sm:pt-12 sm:pb-16 lg:grid-cols-[7fr_5fr]">
        <div className="flex flex-col items-start gap-7">
          {heading("s-display")}
          {actions}
        </div>
        <div className="flex flex-col gap-6 lg:pt-3">
          {lead}
          <Facts ctx={ctx} className="s-border border-t pt-5" />
        </div>
      </Container>
    </section>
  );
}

/** The photo in a wide smile, under a row of teeth. */
export function Smile({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className="s-accent overflow-hidden pt-10 sm:pt-14">
      <Container>
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 text-center">
          {heading("s-display")}
          {lead}
          <div className="[&>div]:justify-center">{actions}</div>
        </div>
      </Container>
      <div className={cn("relative mx-auto mt-9 w-[94%] max-w-[76rem] overflow-hidden bg-[var(--site-primary)] sm:mt-12", hasImage ? "aspect-[5/4] sm:aspect-[21/9]" : "aspect-[3/1]")} style={SMILE}>
        {hasImage && photo("(min-width: 1280px) 1216px, 94vw", cn(COVER, "absolute inset-0"))}
        <div aria-hidden className="absolute inset-x-[1.5%] top-0 flex h-[24%] items-start justify-center gap-[0.5%] sm:h-[30%]">
          {[52, 66, 78, 86, 100, 100, 86, 78, 66, 52].map((height, i) => (
            <span key={i} className={cn("rounded-b-[45%] bg-white shadow-[0_5px_12px_rgb(0_0_0/0.28)]", i === 4 || i === 5 ? "flex-[1.35]" : "flex-1", (i < 2 || i > 7) && "max-sm:hidden")} style={{ height: `${height}%` }} />
          ))}
        </div>
      </div>
      <div className="mt-9 bg-[var(--site-bg)] text-[var(--site-text)] sm:mt-12">
        <Container>
          <Facts ctx={ctx} className="py-6 lg:flex-row lg:flex-wrap lg:justify-between lg:gap-x-12" />
        </Container>
      </div>
    </section>
  );
}

/** The blades of a shutter across the whole screen, opening on the photo. */
export function Aperture({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className="relative isolate overflow-hidden lg:grid lg:min-h-[90svh] lg:grid-cols-[1fr_1fr] lg:items-center">
      <div className="relative -z-10 mx-auto my-[9vw] aspect-square w-[80vw] max-w-[30rem] lg:order-2 lg:my-0 lg:w-full lg:max-w-[min(46rem,86svh)]">
        <div className="absolute inset-0 overflow-hidden rounded-full bg-[var(--site-primary)]">{hasImage && photo("(min-width: 1024px) 50vw, 80vw", "size-full object-cover")}</div>
        <svg aria-hidden viewBox="-50 -50 100 100" className="s-iris absolute inset-0 size-full overflow-visible">
          {IRIS_BLADES.map((points, i) => (
            <polygon key={points} points={points} fill={`color-mix(in srgb, var(--site-surface) ${[100, 62, 24, 80, 40, 8, 70, 30][i]}%, var(--site-bg))`} stroke="var(--site-bg)" strokeWidth="0.35" />
          ))}
        </svg>
      </div>
      <div className={cn("flex flex-col items-start gap-8 px-5 pb-12 sm:px-8 lg:py-14 lg:pr-4", EDGE_LEFT)}>
        {heading("s-display")}
        {lead}
        {actions}
        <Facts ctx={ctx} />
      </div>
    </section>
  );
}

const PAPERS = ["s-primary", "s-accent", "bg-[color-mix(in_srgb,var(--site-accent)_45%,var(--site-bg))]"];
const TABS = ["ml-[2%] sm:ml-[4%]", "ml-[24%] sm:ml-[30%]", "ml-[46%] sm:ml-[56%]"];

/** Folders standing one behind another: a tab for each part of the page, the first one open. */
export function Folders({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const links = ctx.content.sections.flatMap((s) => (s.type === "navigation" ? s.props.links : [])).slice(0, 3);
  return (
    <section {...frame} className="s-surface overflow-hidden px-3 pt-8 sm:px-8 sm:pt-12">
      <div className="mx-auto max-w-[88rem]">
        {links.map((link, i) => (
          <div key={link.target} className={cn("relative", i > 0 && "-mt-px")}>
            <a href={`#${link.target}`} className={cn("s-folder-tab flex h-12 w-[52%] items-center px-[6%] font-semibold sm:h-14 sm:w-[26%] sm:px-9 sm:text-lg", PAPERS[i], TABS[i])}>
              <span className="truncate">{text(ctx, link.label)}</span>
            </a>
            <div aria-hidden className={cn("h-4 rounded-t-xl sm:h-5", PAPERS[i])} />
          </div>
        ))}
        <div className={cn("relative -mt-px grid gap-x-14 gap-y-10 rounded-t-xl bg-[var(--site-bg)] px-5 pt-9 pb-11 sm:px-12 sm:pt-14 sm:pb-14", hasImage && "lg:grid-cols-[6fr_5fr]")}>
          <div className="flex flex-col items-start justify-between gap-9">
            {heading(hasImage ? "s-display-half" : "s-display")}
            <div className="flex flex-col items-start gap-7">
              {lead}
              {actions}
            </div>
            <Facts ctx={ctx} className="s-border w-full border-t pt-5" />
          </div>
          {hasImage && (
            <div className="relative self-start max-lg:order-first lg:rotate-2">
              <div className="aspect-[4/3] bg-white p-2.5 shadow-[0_14px_30px_-14px_rgb(0_0_0/0.45)] sm:p-4 lg:aspect-[5/6] lg:max-h-[66svh] lg:w-full">{photo("(min-width: 1024px) 40vw, 90vw", COVER)}</div>
              <svg aria-hidden viewBox="0 0 30 80" fill="none" stroke="var(--site-text)" strokeWidth="3" strokeLinecap="round" className="absolute -top-5 right-9 h-20 sm:-top-7 sm:h-24">
                <path d="M22 26v34a8 8 0 0 1-16 0V16a11 11 0 0 1 20 0v46" />
              </svg>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
