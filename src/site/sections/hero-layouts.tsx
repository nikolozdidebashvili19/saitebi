import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { AWNING, SLANT } from "../theme";
import { Container, SiteImg } from "../ui";
import { Bubbles, Pass, Postcard, Receipt, Ridge, Snapshots, Spine } from "./hero-papers";
import { COVER, EDGE_LEFT, Facts, firstPrices, galleryPhotos, type HeroParts } from "./hero-parts";
import { Cloth, Film, Mosaic, NumberPlate, Panels, Pole, Seal, Swatches, Week } from "./hero-signs";
import { Aperture, Balcony, Barbell, Comb, Cup, Folders, Mirror, Pillar, Shutter, Smile } from "./hero-trades";

/** A shop seen from the street: the sign, a striped awning, and the photo in the window under it. */
function Awning({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame}>
      <div className="s-primary pt-9 pb-7 text-center sm:pt-12 sm:pb-9">
        <Container>{heading("s-display")}</Container>
      </div>
      <div className="relative">
        <div aria-hidden className={cn("z-10 h-16 w-full sm:h-24", hasImage && "absolute inset-x-0 top-0")} style={AWNING} />
        {hasImage && <div className="aspect-[4/3] max-h-[62svh] w-full sm:aspect-[21/9]">{photo("100vw", COVER)}</div>}
      </div>
      <Container className="grid gap-x-16 gap-y-8 py-10 sm:py-14 lg:grid-cols-[1fr_auto]">
        <div className="flex flex-col items-start gap-7">
          {lead}
          {actions}
        </div>
        <Facts ctx={ctx} className="lg:max-w-[20rem]" />
      </Container>
    </section>
  );
}

/** One round photo, like a plate or a cup from above, sliding off the edge of a painted table. */
function Plate({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className={cn("s-primary overflow-hidden", hasImage && "lg:grid lg:min-h-[84svh] lg:grid-cols-[1fr_1fr]")}>
      {hasImage && (
        <div className="relative max-lg:h-[78vw] max-lg:max-h-[30rem] lg:order-2">
          <div className="absolute aspect-square overflow-hidden rounded-full max-lg:right-[-14vw] max-lg:bottom-0 max-lg:h-[112%] lg:top-1/2 lg:left-0 lg:w-[max(54vw,88svh)] lg:-translate-y-1/2">
            {photo("(min-width: 1024px) 60vw, 90vw", COVER)}
          </div>
        </div>
      )}
      <div className={cn("flex flex-col justify-center gap-8 px-5 py-10 sm:px-8 lg:py-16", hasImage ? cn("lg:pr-12", EDGE_LEFT) : "mx-auto max-w-7xl")}>
        {heading(hasImage ? "s-display-half" : "s-display")}
        {lead}
        {actions}
        <Facts ctx={ctx} className="s-border w-full border-t pt-5" />
      </div>
    </section>
  );
}

/** The photo cut at an angle, with a stripe of the main color along the cut. */
function Slant({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className={cn("relative isolate overflow-hidden", hasImage && "lg:flex lg:min-h-[86svh] lg:items-center")}>
      {hasImage && (
        <div className="relative -z-10 h-[46svh] lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[62%]">
          <div aria-hidden className="absolute inset-0 bg-[var(--site-primary)] max-lg:[clip-path:var(--slant-stripe-narrow)] lg:[clip-path:var(--slant-stripe)]" style={SLANT} />
          <div className="absolute inset-0 max-lg:[clip-path:var(--slant-photo-narrow)] lg:[clip-path:var(--slant-photo)]" style={SLANT}>
            {photo("(min-width: 1024px) 62vw, 100vw", COVER)}
          </div>
        </div>
      )}
      <div className={cn("flex flex-col gap-8 px-5 pt-6 pb-12 sm:px-8 lg:py-16", EDGE_LEFT, hasImage ? "lg:w-1/2" : "border-l-[1.25rem] border-[var(--site-primary)]")}>
        {heading(hasImage ? "s-display-half" : "s-display")}
        {lead}
        {actions}
        <Facts ctx={ctx} className="s-muted" />
      </div>
    </section>
  );
}

/** A printed card with a double border lying on the photo: the name, the first prices, the address. */
function Printed({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const prices = firstPrices(ctx, 8);
  return (
    <section {...frame} className="relative isolate bg-[var(--site-primary)] px-5 py-10 sm:px-8 sm:py-16 lg:py-20">
      {hasImage && <div className="absolute inset-0 -z-10">{photo("100vw", COVER)}</div>}
      <div className="mx-auto max-w-3xl bg-[var(--site-bg)] p-2.5 sm:p-4">
        <div className="flex flex-col items-center gap-8 border-4 border-double border-[var(--site-primary)] px-5 py-9 text-center sm:px-12 sm:py-12">
          {heading("s-display-half")}
          {lead}
          {prices.length > 0 && (
            <ul className={cn("w-full gap-x-12 text-left", prices.length > 3 && "sm:columns-2")}>
              {prices.map((item) => (
                <li key={item.id} className="break-inside-avoid">
                  <a href={`#${item.section}`} className="flex items-baseline gap-2.5 py-2 text-lg hover:text-[var(--site-primary)]">
                    <span className="min-w-0 break-words">{item.name}</span>
                    <span aria-hidden className="s-leader" />
                    <span className="font-semibold whitespace-nowrap tabular-nums">{item.price}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {actions}
          <Facts ctx={ctx} className="s-muted items-center" />
        </div>
      </div>
    </section>
  );
}

/** A tiled wall: the name, photos, prices and facts each on a tile of their own. */
function Tiles({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  const gallery = galleryPhotos(ctx, 2);
  const prices = firstPrices(ctx, 4 - gallery.length);
  const small: ReactNode[] = [
    ...prices.map((item, i) => (
      <a key={item.id} href={`#${item.section}`} className={cn("s-radius flex min-h-36 flex-col justify-between gap-4 p-5", i % 2 ? "s-primary" : "s-surface")}>
        <span className="text-lg font-medium break-words">{item.name}</span>
        <span className="s-heading text-2xl tabular-nums sm:text-3xl">{item.price}</span>
      </a>
    )),
    ...gallery.map((image) => (
      <div key={image.mediaId} className="s-radius relative min-h-36 overflow-hidden">
        <SiteImg ctx={ctx} image={image} sizes="(min-width: 1024px) 25vw, 50vw" className="absolute inset-0 size-full object-cover" />
      </div>
    )),
  ];
  return (
    <section {...frame} className="flex flex-col gap-2.5 px-2.5 pt-1 pb-2.5 sm:gap-3.5 sm:px-3.5 sm:pb-3.5">
      <div className={cn("grid gap-2.5 sm:gap-3.5", hasImage && "lg:grid-cols-2")}>
        <div className="grid gap-2.5 sm:gap-3.5">
          <div className="s-primary s-radius flex flex-col justify-end p-6 pt-14 sm:p-9 sm:pt-24">{heading("s-display-half")}</div>
          <div className="s-surface s-radius flex flex-col items-start gap-6 p-6 sm:p-9">
            {lead}
            {actions}
            <Facts ctx={ctx} />
          </div>
        </div>
        {hasImage && <div className="s-radius relative min-h-[60vw] overflow-hidden max-lg:-order-1 lg:min-h-[34rem]">{photo("(min-width: 1024px) 50vw, 100vw", cn(COVER, "absolute inset-0"))}</div>}
      </div>
      {small.length > 0 && <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none [&>:last-child:nth-child(odd)]:max-lg:col-span-2">{small}</div>}
    </section>
  );
}

/** The photo in a tall arched window that stands on the floor of the page. */
function Arch({ frame, ctx, heading, lead, actions, hasImage, photo }: HeroParts) {
  return (
    <section {...frame} className="s-surface">
      <Container className={cn("grid items-end gap-x-16 gap-y-10 pt-10 lg:pt-14", hasImage && "lg:grid-cols-[1fr_minmax(0,30rem)]")}>
        <div className="flex flex-col gap-8 lg:self-center lg:py-14">
          {heading("s-display-half")}
          {lead}
          {actions}
          <Facts ctx={ctx} className="s-border border-t pt-5" />
        </div>
        {hasImage && (
          <div className="mx-auto w-full max-w-[24rem] rounded-t-full border-2 border-b-0 border-[var(--site-primary)] px-3 pt-3 lg:max-w-none">
            <div className="aspect-[3/4] max-h-[76svh] w-full overflow-hidden rounded-t-full">{photo("(min-width: 1024px) 456px, 90vw", COVER)}</div>
          </div>
        )}
      </Container>
    </section>
  );
}

export const PAINTED_LAYOUTS = {
  awning: Awning,
  plate: Plate,
  slant: Slant,
  printed: Printed,
  tiles: Tiles,
  arch: Arch,
  swatches: Swatches,
  mosaic: Mosaic,
  pole: Pole,
  week: Week,
  pass: Pass,
  panels: Panels,
  cloth: Cloth,
  seal: Seal,
  snapshots: Snapshots,
  receipt: Receipt,
  postcard: Postcard,
  ridge: Ridge,
  bubbles: Bubbles,
  numberplate: NumberPlate,
  film: Film,
  spine: Spine,
  pillar: Pillar,
  shutter: Shutter,
  mirror: Mirror,
  barbell: Barbell,
  comb: Comb,
  cup: Cup,
  balcony: Balcony,
  smile: Smile,
  aperture: Aperture,
  folders: Folders,
};
