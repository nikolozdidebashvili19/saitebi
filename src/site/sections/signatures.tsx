import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import type { ImageRef, SectionOf } from "@/lib/site/content-schema";
import { formatPrice, headingText, text, type RenderContext } from "../render-context";
import { TOOTH } from "../theme";
import { Heading, SectionShell, SiteImg } from "../ui";

/** Price lists and photo walls that only one trade would have. Each belongs to an opening in hero-trades.tsx. */

type ListProps<T extends "services" | "menu" | "memberships"> = { section: SectionOf<T>; ctx: RenderContext };
type Service = SectionOf<"services">["props"]["items"][number];

const details = (ctx: RenderContext, item: Service) =>
  [text(ctx, item.description), item.durationMinutes && format(ctx.t.site.minutes, { n: String(item.durationMinutes) })].filter(Boolean).join(" · ");

function head({ section, ctx }: { section: SectionOf<"services" | "menu" | "memberships">; ctx: RenderContext }) {
  return { id: section.id, ctx, heading: section.props.heading, intro: section.props.intro };
}

/** Parking bays: the prices painted on the workshop floor between thick lines. */
function Bays({ section, ctx }: ListProps<"services">) {
  return (
    <SectionShell {...head({ section, ctx })} tone="surface" layout="top">
      <ul className="grid gap-y-10 border-r-[0.6rem] border-[var(--site-primary)] sm:grid-cols-2 lg:grid-cols-3">
        {section.props.items.map((item) => (
          <li key={item.id} data-node-id={item.id} className="flex min-h-40 min-w-0 flex-col justify-between gap-6 border-l-[0.6rem] border-[var(--site-primary)] px-5 pt-1 pb-8 sm:min-h-72 sm:px-7">
            <div>
              <SiteImg ctx={ctx} image={item.image} sizes="(min-width: 1024px) 30vw, 90vw" className="mb-5 aspect-[16/9] w-full object-cover" />
              <p className="s-heading text-2xl break-words sm:text-[1.7rem]">{headingText(ctx, item.name)}</p>
              {details(ctx, item) && <p className="s-muted mt-2">{details(ctx, item)}</p>}
            </div>
            {item.price && <p className="s-heading text-4xl whitespace-nowrap text-[var(--site-primary)] tabular-nums sm:text-5xl">{formatPrice(ctx, item.price)}</p>}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

/** A quiet card of treatments, every name on an axis of its own. */
function Couture({ section, ctx }: ListProps<"services">) {
  return (
    <SectionShell {...head({ section, ctx })} layout="center">
      <ul className="s-border mx-auto grid max-w-5xl md:grid-cols-2 md:[&>li:nth-child(even)]:border-l">
        {section.props.items.map((item) => (
          <li key={item.id} data-node-id={item.id} className="s-border flex min-w-0 flex-col items-center px-4 py-9 text-center sm:px-10 sm:py-12">
            <SiteImg ctx={ctx} image={item.image} sizes="160px" className="mb-6 aspect-[4/5] w-32 rounded-[50%] object-cover" />
            <Heading as="p" size="s-item">
              {headingText(ctx, item.name)}
            </Heading>
            {details(ctx, item) && <p className="s-muted mt-3 max-w-[34ch]">{details(ctx, item)}</p>}
            {item.price && <p className="mt-4 text-lg font-semibold text-[var(--site-primary)] tabular-nums">{formatPrice(ctx, item.price)}</p>}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

const LENGTHS = ["lg:w-[94%]", "lg:w-[70%]", "lg:w-[82%]", "lg:w-[62%]", "lg:w-[88%]"];

/** Teeth of a comb growing out of the edge of the page, one for each service. */
function Teeth({ section, ctx }: ListProps<"services">) {
  return (
    <div className="overflow-x-clip">
      <SectionShell {...head({ section, ctx })} layout="top">
        <ul className="ml-[calc(50%-50vw)] flex flex-col gap-3 sm:gap-4">
          {section.props.items.map((item, i) => (
            <li key={item.id} data-node-id={item.id} className={cn("flex w-full items-center gap-5 rounded-r-full py-4 pr-7 pl-5 sm:py-5 sm:pr-12 sm:pl-[max(2rem,calc(50vw-38rem))]", LENGTHS[i % LENGTHS.length], i % 2 ? "s-surface" : "s-primary")}>
              <SiteImg ctx={ctx} image={item.image} sizes="64px" className="size-16 shrink-0 rounded-full object-cover" />
              <div className="min-w-0 flex-1">
                <p className="s-heading text-xl break-words sm:text-3xl">{headingText(ctx, item.name)}</p>
                {details(ctx, item) && <p className="s-muted mt-1">{details(ctx, item)}</p>}
              </div>
              {item.price && <p className="text-xl font-bold whitespace-nowrap tabular-nums sm:text-3xl">{formatPrice(ctx, item.price)}</p>}
            </li>
          ))}
        </ul>
      </SectionShell>
    </div>
  );
}

/** Heavy room keys, laid out as on a reception desk. */
function Keys({ section, ctx }: ListProps<"services">) {
  return (
    <SectionShell {...head({ section, ctx })} layout="top">
      <ul className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
        {section.props.items.map((item) => (
          <li key={item.id} data-node-id={item.id} className="flex min-w-0 items-center">
            <span aria-hidden className="-mr-6 size-14 shrink-0 rounded-full border-[5px] border-[var(--site-accent)] sm:-mr-8 sm:size-20" />
            <div className="s-primary s-key relative flex min-h-40 min-w-0 flex-1 items-center gap-5 py-6 pr-5 pl-16 sm:min-h-48 sm:pr-8 sm:pl-24">
              <span aria-hidden className="absolute top-1/2 left-5 size-5 -translate-y-1/2 rounded-full bg-[var(--site-bg)] sm:left-8 sm:size-6" />
              <div className="min-w-0 flex-1">
                <p className="s-heading text-2xl break-words sm:text-3xl">{headingText(ctx, item.name)}</p>
                {details(ctx, item) && <p className="mt-1.5">{details(ctx, item)}</p>}
                {item.price && <p className="mt-3 text-xl font-bold tabular-nums sm:text-2xl">{formatPrice(ctx, item.price)}</p>}
              </div>
              <SiteImg ctx={ctx} image={item.image} sizes="160px" className="aspect-square w-24 shrink-0 object-cover sm:w-36" />
            </div>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

/** Every treatment on a tooth. */
function Crowns({ section, ctx }: ListProps<"services">) {
  return (
    <SectionShell {...head({ section, ctx })} layout="center">
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-9">
        {section.props.items.map((item, i) => (
          <li key={item.id} data-node-id={item.id} className="relative isolate flex min-h-72 w-full max-w-68 flex-col items-center px-8 pt-11 pb-25 text-center sm:min-h-96 sm:max-w-80 sm:px-9 sm:pt-14 sm:pb-32 sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.3%-1rem)]">
            <svg aria-hidden viewBox="0 0 200 240" preserveAspectRatio="none" className={cn("absolute inset-0 -z-10 size-full", i % 3 === 1 ? "text-[var(--site-accent)]" : "text-[var(--site-surface)]")}>
              <path fill="currentColor" d={TOOTH} />
            </svg>
            <SiteImg ctx={ctx} image={item.image} sizes="96px" className="mb-4 size-20 rounded-full object-cover" />
            <p className="s-heading w-full text-2xl break-words">{headingText(ctx, item.name)}</p>
            {details(ctx, item) && <p className="mt-2">{details(ctx, item)}</p>}
            {item.price && <p className="s-heading mt-auto pt-4 text-3xl tabular-nums">{formatPrice(ctx, item.price)}</p>}
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

/** A folder for every service, the price on its tab. */
function Files({ section, ctx }: ListProps<"services">) {
  return (
    <SectionShell {...head({ section, ctx })} layout="top">
      <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
        {section.props.items.map((item, i) => {
          const paint = ["s-primary", "s-accent", "s-surface"][i % 3];
          return (
            <li key={item.id} data-node-id={item.id} className="flex min-w-0 flex-col">
              {item.price && <p className={cn("s-folder-tab flex h-12 w-max min-w-[40%] items-center px-9 text-lg font-bold tabular-nums", paint, i % 2 === 1 && "self-end")}>{formatPrice(ctx, item.price)}</p>}
              <div className={cn("-mt-px flex min-h-44 flex-1 items-start gap-5 rounded-xl p-6 sm:p-8", item.price && (i % 2 ? "rounded-tr-none" : "rounded-tl-none"), paint)}>
                <div className="min-w-0 flex-1">
                  <p className="s-heading text-2xl break-words sm:text-3xl">{headingText(ctx, item.name)}</p>
                  {details(ctx, item) && <p className="s-muted mt-2 max-w-[44ch]">{details(ctx, item)}</p>}
                </div>
                <SiteImg ctx={ctx} image={item.image} sizes="128px" className="size-28 shrink-0 object-cover" />
              </div>
            </li>
          );
        })}
      </ul>
    </SectionShell>
  );
}

/** An open menu: two pages in one thin frame, the courses running from the first to the second. */
export function MenuBook({ section, ctx }: ListProps<"menu">) {
  return (
    <SectionShell {...head({ section, ctx })} layout="center">
      <div className="border border-[var(--site-accent)] p-1.5">
        <div className="gap-x-24 border border-[var(--site-accent)] px-5 py-9 [column-rule:1px_solid_var(--site-accent)] sm:px-12 sm:py-14 lg:columns-2">
          {section.props.categories.map((category) => (
            <div key={category.id} data-node-id={category.id} className="mb-12 last:mb-0">
              <h3 className="s-heading mb-6 break-after-avoid text-center text-[clamp(1.5rem,2.4vw,2rem)] text-[var(--site-primary)]">{headingText(ctx, category.name)}</h3>
              <ul className="flex flex-col gap-5">
                {category.items.map((item) => (
                  <li key={item.id} data-node-id={item.id} className="flex break-inside-avoid items-start gap-4">
                    <SiteImg ctx={ctx} image={item.image} sizes="80px" className="size-20 shrink-0 object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-5 text-lg sm:text-xl">
                        <p className="min-w-0 break-words">{text(ctx, item.name)}</p>
                        <p className="whitespace-nowrap text-[var(--site-primary)] tabular-nums">{formatPrice(ctx, item.price)}</p>
                      </div>
                      {item.description && <p className="s-muted mt-1 max-w-[44ch]">{text(ctx, item.description)}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  );
}

/** A felt letter board in a frame, the letters pressed into its grooves. */
export function LetterBoard({ section, ctx }: ListProps<"menu">) {
  return (
    <SectionShell {...head({ section, ctx })} layout="center">
      <div className="s-felt grid gap-x-16 gap-y-12 rounded-md border-[0.8rem] border-[var(--site-accent)] px-5 py-9 text-[var(--site-bg)] sm:border-[1.25rem] sm:px-12 sm:py-14 lg:grid-cols-2">
        {section.props.categories.map((category) => (
          <div key={category.id} data-node-id={category.id} className="min-w-0">
            <h3 className="mb-5 text-2xl font-bold tracking-[0.06em] text-[var(--site-accent)] sm:text-3xl">{text(ctx, category.name).toUpperCase()}</h3>
            <ul className="flex flex-col gap-4">
              {category.items.map((item) => (
                <li key={item.id} data-node-id={item.id} className="flex items-start gap-4">
                  <SiteImg ctx={ctx} image={item.image} sizes="64px" className="size-16 shrink-0 rounded-md object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="text-lg leading-snug font-medium tracking-[0.06em] break-words sm:text-xl">{text(ctx, item.name).toUpperCase()}</p>
                    {item.description && <p className="mt-0.5">{text(ctx, item.description)}</p>}
                  </div>
                  <p className="text-lg leading-snug font-medium whitespace-nowrap tabular-nums sm:text-xl">{formatPrice(ctx, item.price)}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </SectionShell>
  );
}

const DISCS = ["size-60", "size-68", "size-76"];

/** Weight plates that grow with the plan. */
export function PlatePlans({ section, ctx }: ListProps<"memberships">) {
  return (
    <SectionShell {...head({ section, ctx })} layout="top">
      <ul className="flex flex-wrap items-end justify-center gap-x-8 gap-y-14 lg:justify-between">
        {section.props.plans.map((plan, i) => (
          <li key={plan.id} data-node-id={plan.id} className="flex w-full max-w-80 flex-col items-center gap-6 self-stretch sm:w-auto">
            <div className={cn("mt-auto flex max-w-full items-center justify-center rounded-full p-3.5", DISCS[Math.min(i, 2)], plan.highlighted ? "s-accent" : "s-primary")}>
              <div className="flex size-full flex-col items-center justify-center rounded-full border-2 border-current px-6 text-center">
                <p className="s-heading text-xl break-words sm:text-2xl">{headingText(ctx, plan.name)}</p>
                <span aria-hidden className="my-3 size-7 rounded-full bg-[var(--site-bg)]" />
                <p className="s-heading text-4xl whitespace-nowrap tabular-nums">{formatPrice(ctx, plan.price)}</p>
                <p>{ctx.t.site.perPeriod[plan.period]}</p>
              </div>
            </div>
            <ul className="flex w-76 max-w-full flex-col gap-2 lg:min-h-28">
              {plan.features.map((feature, n) => (
                <li key={n} className="flex gap-2.5">
                  <Icon name="check" className="mt-1 size-4.5" />
                  {text(ctx, feature)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </SectionShell>
  );
}

const FRAMES = ["w-full sm:w-[56%]", "w-[46%] sm:w-[28%]", "w-[44%] sm:w-[26%]", "w-full sm:w-[42%]", "w-[60%] sm:w-[24%]"];

/** Matted prints hung as in an exhibition. */
export function GalleryWall({ images, ctx }: { images: ImageRef[]; ctx: RenderContext }) {
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-[4%] gap-y-9 sm:gap-y-14">
      {images.map((image, i) => (
        <li key={`${image.mediaId}-${i}`} className={cn("border-[6px] border-[color-mix(in_srgb,var(--site-text)_16%,var(--site-bg))] bg-white p-[4%] shadow-[0_22px_34px_-16px_rgb(0_0_0/0.6)] sm:border-8 sm:p-[2.6%]", FRAMES[i % FRAMES.length])}>
          <SiteImg ctx={ctx} image={image} sizes="(min-width: 640px) 56vw, 100vw" className="w-full" />
        </li>
      ))}
    </ul>
  );
}

/** Service lists by the name of their layout. */
export const TRADE_SERVICES = { bays: Bays, couture: Couture, teeth: Teeth, keys: Keys, crowns: Crowns, files: Files };
