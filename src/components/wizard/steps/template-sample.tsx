import type { CSSProperties } from "react";
import { Icon } from "@/components/ui/icon";
import type { Locale, Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format-price";
import type { TemplateSummary } from "@/server/templates";
import { headline } from "@/site/render-context";
import { AWNING, HEADING_STYLE, SLANT, themeStyle } from "@/site/theme";
import type { SampleItems } from "../sample-items";
import { themedOpenings } from "./template-sample-openings";

const PRIMARY = { background: "var(--site-primary)", color: "var(--site-primary-text)" };
const SURFACE = { background: "var(--site-surface)" };
const ROUND = { borderRadius: "calc(var(--site-radius) * 0.6)" };

/** The owner's future website in the design's real colors, letters and layout, with their own name, photo and prices. */
export function TemplateSample({
  template,
  name,
  logoUrl,
  coverUrl,
  description,
  facts = [],
  sample,
  locale,
  t,
}: {
  template: Pick<TemplateSummary, "theme" | "variants">;
  name: string;
  logoUrl?: string | null;
  coverUrl: string | null;
  description?: string;
  /** Address and phone. */
  facts?: string[];
  sample: SampleItems | null;
  locale: Locale;
  t: Messages;
}) {
  const { theme, variants } = template;
  const hero = variants.hero;
  const names = t.generation.sectionNames;
  const listTitle = names[sample?.section ?? "about"];

  // The website's own type size, measured against the sample instead of the window.
  const size = `calc(${(themeStyle(theme) as Record<string, string>)["--site-display"].match(/([\d.]+)vw/)![1]} * 1.55cqw)`;
  const longestWord = Math.max(1, ...name.split(/[\s-]+/).map((word) => word.length));
  // Like the website's own headings, a title shrinks until its longest word fits `room`.
  const title = (className = "", { scale = 1, room = 86 } = {}) => (
    <p className={cn("line-clamp-3 pb-[0.12em] break-words", className)} style={{ ...HEADING_STYLE, fontSize: `min(${size} * ${scale}, ${room}cqw / (${longestWord} * var(--site-heading-letter)))` }}>
      {headline(theme, name)}
    </p>
  );
  const photo = (className: string, style?: CSSProperties) => (
    <div className={cn("flex items-center justify-center overflow-hidden", className)} style={{ background: "color-mix(in srgb, var(--site-primary) 28%, var(--site-surface))", ...style }}>
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- already-optimized storage image
        <img src={coverUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      ) : (
        <Icon name="image" className="size-7" />
      )}
    </div>
  );
  const button = (inverted = false) => (
    <span
      className="inline-block self-start px-3 py-1.5 text-[11px] font-semibold"
      style={{ ...(inverted ? { background: "var(--site-primary-text)", color: "var(--site-primary)" } : PRIMARY), ...ROUND }}
    >
      {names.contact}
    </span>
  );
  const words = (description || facts.length > 0) && (
    <div className="flex min-w-0 flex-col gap-0.5 text-[11px] leading-relaxed break-words">
      {description && <p className="line-clamp-3">{description}</p>}
      {facts.map((fact) => (
        <p key={fact} className="line-clamp-2 font-semibold">
          {fact}
        </p>
      ))}
    </div>
  );
  const items = (sample?.items ?? []).map((item) => ({ ...item, price: item.price === undefined ? "" : formatPrice(Math.round(item.price * 100), "GEL", locale) }));
  const leaders = sample && (
    <ul className="w-full text-xs">
      {items.map((item) => (
        <li key={item.id} className="flex items-baseline gap-2 py-1">
          <span className="truncate">{item.name}</span>
          <span className="min-w-3 flex-1 border-b border-dotted border-current opacity-50" />
          <span className="shrink-0 font-semibold tabular-nums">{item.price}</span>
        </li>
      ))}
    </ul>
  );
  const ruled = (
    <ul className="text-xs">
      {items.map((item) => (
        <li key={item.id} className="flex justify-between gap-3 border-t py-1.5 first:border-t-0" style={{ borderColor: "var(--site-border)" }}>
          <span className="truncate">{item.name}</span>
          <span className="shrink-0 font-semibold tabular-nums">{item.price}</span>
        </li>
      ))}
    </ul>
  );
  const listTitleText = (
    <p className="truncate text-base" style={HEADING_STYLE}>
      {headline(theme, listTitle)}
    </p>
  );
  const columns = (painted: boolean) => (
    <ul className="grid grid-cols-3 gap-1.5 text-[10px] leading-snug">
      {items.map((item, i) => (
        <li
          key={item.id}
          className={cn("flex min-w-0 flex-col justify-between gap-2", painted ? "p-2" : "border-t-2 pt-1.5")}
          style={painted ? { ...(i === 0 ? PRIMARY : SURFACE), ...ROUND } : { borderColor: "var(--site-primary)" }}
        >
          <span className="line-clamp-2 break-words">{item.name}</span>
          <span className="text-sm tabular-nums" style={HEADING_STYLE}>
            {item.price}
          </span>
        </li>
      ))}
    </ul>
  );
  const large = (
    <ul className="border-b border-current">
      {items.map((item) => (
        <li key={item.id} className="flex items-baseline justify-between gap-3 border-t border-current py-1">
          <span className="truncate text-base" style={HEADING_STYLE}>
            {headline(theme, item.name)}
          </span>
          <span className="shrink-0 text-xs font-bold tabular-nums">{item.price}</span>
        </li>
      ))}
    </ul>
  );
  /** The first list of the page in the layout the design gives it. */
  const list = () => {
    switch (sample && variants[sample.section]) {
      case "cards":
        return columns(true);
      case "grid":
        return columns(false);
      case "rows":
        return large;
      default:
        return leaders;
    }
  };
  const next = sample && (
    <>
      {variants[sample.section] === "board" ? (
        <div className="mx-5 grid grid-cols-[4fr_7fr] gap-3 border-t border-current py-3">
          <div className="min-w-0 text-sm leading-tight break-words" style={HEADING_STYLE}>
            {headline(theme, listTitle)}
          </div>
          {leaders}
        </div>
      ) : theme.headings === "band" ? (
        <>
          <div className="px-5 py-2" style={SURFACE}>
            {listTitleText}
          </div>
          <div className="px-5 pt-2 pb-3">{list()}</div>
        </>
      ) : (
        <div className="px-5 pt-3 pb-3">
          <div className="mb-1.5">{listTitleText}</div>
          {list()}
        </div>
      )}
    </>
  );

  const brand = logoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- already-optimized storage image
    <img src={logoUrl} alt="" className="h-6 max-w-24 object-contain" />
  ) : (
    <span className="truncate font-semibold">{name}</span>
  );
  const links = [names.about, listTitle, names.contact];
  const nav =
    variants.navigation === "centered" ? (
      <div className="flex flex-col items-center gap-1 border-b px-5 pt-3 pb-2" style={{ borderColor: "var(--site-border)" }}>
        <div className="flex max-w-full text-sm">{brand}</div>
        <p className="flex max-w-full gap-3 text-[9px] whitespace-nowrap">
          {links.map((link) => (
            <span key={link}>{link}</span>
          ))}
        </p>
      </div>
    ) : (
      <div className="flex items-center justify-between gap-3 px-5 py-3 text-[11px]" style={variants.navigation === "split" ? PRIMARY : undefined}>
        {brand}
        <span className="flex w-4 shrink-0 flex-col gap-1">
          <span className="border-t-[1.5px] border-current" />
          <span className="border-t-[1.5px] border-current" />
        </span>
      </div>
    );

  const opening = {
    ...themedOpenings({ name: headline(theme, name), phone: facts.find((fact) => /^[+\d\s()-]+$/.test(fact)) ?? "", title, photo, words, button, leaders, items, dark: theme.mode === "dark" }),
    poster: (
      <>
        <div className="flex flex-col gap-2.5 px-5 pt-1 pb-4">
          {title()}
          {words}
          {button()}
        </div>
        {photo("relative mr-5 min-h-[34cqw] flex-1")}
      </>
    ),
    block: (
      <div className="flex flex-1" style={PRIMARY}>
        <div className="flex w-[46%] shrink-0 flex-col justify-between gap-3 py-4 pr-3 pl-5">
          {title("relative z-10 -mr-24", { scale: 0.8 })}
          <div className="flex flex-col gap-3">
            {words}
            {button(true)}
          </div>
        </div>
        {photo("relative mt-[27cqw] min-w-0 flex-1", { borderTopLeftRadius: "calc(var(--site-radius) * 1.8)" })}
      </div>
    ),
    framed: (
      <div className="flex flex-1 flex-col">
        <div className="flex flex-col gap-2.5 px-5 pt-3 pb-4" style={SURFACE}>
          {title()}
          {words}
          {button()}
        </div>
        <div className="relative min-h-[36cqw] flex-1" style={{ background: "linear-gradient(var(--site-surface) 50%, var(--site-primary) 50%)" }}>
          {photo("absolute inset-x-5 top-0 bottom-4", ROUND)}
        </div>
      </div>
    ),
    full_image: (
      <div className="relative flex flex-1 items-end pt-[34cqw]">
        {photo("absolute inset-0")}
        <div className="relative flex w-4/5 flex-col gap-2 pt-4 pr-5 pb-1 pl-5" style={{ background: "var(--site-bg)" }}>
          {title("", { room: 68 })}
          {words}
          {button()}
        </div>
      </div>
    ),
    split: (
      <div className="grid flex-1 grid-cols-[5fr_6fr]">
        <div className="relative">{photo("absolute inset-0")}</div>
        <div className="flex min-w-0 flex-col justify-between gap-3 py-3 pr-5 pl-4">
          {title("", { scale: 0.85, room: 46 })}
          <div className="flex flex-col gap-3">
            {words}
            {button()}
          </div>
        </div>
      </div>
    ),
    minimal: (
      <>
        <div className="flex flex-col gap-2.5 px-5 pt-1 pb-3">
          {title("", { scale: 0.85 })}
          {words}
          {button()}
        </div>
        {sample && <div className="mx-5 mb-4 border-t-2 border-current">{ruled}</div>}
        {photo("relative min-h-[34cqw] flex-1")}
      </>
    ),
    centered: (
      <div className="flex flex-1 flex-col items-center gap-3 px-5 pt-2.5 pb-2">
        {title("text-center")}
        {photo("relative min-h-[44cqw] w-[62%] flex-1")}
        {words && <div className="text-center">{words}</div>}
        <div className="flex">{button()}</div>
      </div>
    ),
    awning: (
      <div className="flex flex-1 flex-col">
        <div className="px-5 pt-3 pb-3 text-center" style={PRIMARY}>
          {title("", { scale: 0.9 })}
        </div>
        <div className="relative min-h-[46cqw] flex-1">
          {photo("absolute inset-0")}
          <div className="absolute inset-x-0 top-0 h-[13cqw]" style={{ ...AWNING, "--stripe": "calc(100cqw / 11)" } as CSSProperties} />
        </div>
        <div className="flex flex-col gap-2.5 px-5 pt-3 pb-3">
          {words}
          {button()}
        </div>
      </div>
    ),
    plate: (
      <div className="relative flex flex-1 flex-col justify-between gap-3 overflow-clip px-5 pt-3 pb-4" style={PRIMARY}>
        {title("relative z-10", { scale: 0.9 })}
        <div className="relative min-h-[62cqw] flex-1">{photo("absolute top-0 left-[8cqw] aspect-square w-[104cqw] rounded-full")}</div>
        {/* The words cover the lower edge of the photo; a button alone may lie on it. */}
        <div className={cn("relative z-10 flex flex-col gap-2.5", words && "-mx-5 -mb-4 px-5 pt-3 pb-4")} style={words ? PRIMARY : undefined}>
          {words}
          {button(true)}
        </div>
      </div>
    ),
    slant: (
      <div className="flex flex-1 flex-col">
        <div className="relative min-h-[62cqw] flex-1">
          <div className="absolute inset-0" style={{ ...SLANT, background: "var(--site-primary)", clipPath: "var(--slant-stripe-narrow)" }} />
          {photo("absolute inset-0", { ...SLANT, clipPath: "var(--slant-photo-narrow)" })}
        </div>
        <div className="-mt-[5cqw] flex flex-col gap-2.5 px-5">
          {title("relative")}
          {words}
          {button()}
        </div>
      </div>
    ),
    printed: (
      <div className="relative flex flex-1 items-center px-6 py-7">
        {photo("absolute inset-0")}
        <div className="relative w-full p-1.5" style={{ background: "var(--site-bg)" }}>
          <div className="flex flex-col items-center gap-3 border-3 border-double px-3 py-5 text-center" style={{ borderColor: "var(--site-primary)" }}>
            {title("w-full", { scale: 0.8, room: 66 })}
            {words}
            {leaders}
            <div className="flex">{button()}</div>
          </div>
        </div>
      </div>
    ),
    tiles: (
      <div className="grid flex-1 grid-cols-2 grid-rows-[auto_minmax(38cqw,1fr)_auto] gap-1.5 px-1.5 pb-1.5">
        <div className="col-span-2 flex flex-col gap-2.5 p-4 pt-8" style={{ ...PRIMARY, ...ROUND }}>
          {title("", { scale: 0.9, room: 78 })}
          {words}
        </div>
        <div className="relative overflow-hidden" style={ROUND}>
          {photo("absolute inset-0")}
        </div>
        <div className="flex flex-col justify-between gap-2 p-3.5" style={{ ...SURFACE, ...ROUND }}>
          <span className="line-clamp-3 text-sm leading-tight break-words" style={HEADING_STYLE}>
            {headline(theme, listTitle)}
          </span>
          {button()}
        </div>
        <ul className="col-span-2 grid auto-cols-fr grid-flow-col gap-1.5 text-[10px] leading-snug">
          {items.map((item, i) => (
            <li key={item.id} className="flex min-h-[23cqw] min-w-0 flex-col justify-between p-2.5" style={{ ...(i % 2 ? PRIMARY : SURFACE), ...ROUND }}>
              <span className="line-clamp-2 break-words">{item.name}</span>
              <span className="text-base tabular-nums" style={HEADING_STYLE}>
                {item.price}
              </span>
            </li>
          ))}
        </ul>
      </div>
    ),
    arch: (
      <div className="flex flex-1 flex-col items-center gap-3 px-5 pt-3" style={SURFACE}>
        <div className="flex w-full flex-col gap-2.5">
          {title("", { scale: 0.85 })}
          {words}
          {button()}
        </div>
        <div className="flex min-h-[62cqw] w-[66%] flex-1 rounded-t-full border-[1.5px] border-b-0 px-1.5 pt-1.5" style={{ borderColor: "var(--site-primary)" }}>
          {photo("relative flex-1 rounded-t-full")}
        </div>
      </div>
    ),
  }[hero];

  return (
    <div
      aria-hidden
      style={{ ...themeStyle(theme), background: "var(--site-bg)", color: "var(--site-text)", fontFamily: "var(--site-body-font)" }}
      className="@container flex aspect-[5/7] flex-col overflow-clip"
    >
      {nav}
      {opening}
      {/* Some opening screens already have the prices. */}
      {!["minimal", "printed", "tiles", "swatches", "receipt"].includes(hero) && next}
    </div>
  );
}
