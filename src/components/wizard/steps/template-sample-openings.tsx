import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Medallion, PatternFill, Trim } from "@/site/patterns";
import "@/site/site.css";
import { HEADING_STYLE, OCTAGRAM, STRIPS, swatchColor } from "@/site/theme";

/** The pieces a small preview is put together from. */
export interface SampleParts {
  name: string;
  phone: string;
  title: (className?: string, options?: { scale?: number; room?: number }) => ReactNode;
  photo: (className: string, style?: CSSProperties) => ReactNode;
  words: ReactNode;
  button: (inverted?: boolean) => ReactNode;
  /** Names and prices joined by dots. */
  leaders: ReactNode;
  items: { id: string; name: string; price: string }[];
  dark: boolean;
}

const PRIMARY = { background: "var(--site-primary)", color: "var(--site-primary-text)" };
const ACCENT = { background: "var(--site-accent)", color: "var(--site-accent-text)" };
const SURFACE = { background: "var(--site-surface)" };

/** Small versions of the opening screens in hero-signs.tsx and hero-papers.tsx. */
export function themedOpenings({ name, phone, title, photo, words, button, leaders, items, dark }: SampleParts) {
  const stack = "flex flex-col gap-2.5 px-5 py-4";
  return {
    swatches: (
      <div className="flex flex-1 flex-col gap-3 px-5 pt-1 pb-3">
        {title()}
        {words}
        {photo("relative min-h-[34cqw] flex-1")}
        <ul className="grid auto-cols-fr grid-flow-col items-end gap-1.5 text-[10px] leading-snug">
          {(items.length ? items : [null, null, null]).map((item, i, all) => (
            <li key={item?.id ?? i} className="flex min-w-0 flex-col border" style={{ borderColor: "var(--site-border)" }}>
              <span style={{ background: swatchColor(i, all.length), height: `${24 - (i % 2) * 5}cqw` }} />
              {item && (
                <span className="flex flex-col px-1.5 py-1">
                  <span className="truncate">{item.name}</span>
                  <span className="font-semibold tabular-nums">{item.price}</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    ),
    mosaic: (
      <>
        <div className="relative flex min-h-[74cqw] flex-1 items-center justify-center overflow-hidden">
          <PatternFill name="mosaic" scale={0.8} />
          <div className="relative size-[68cqw]">
            <div className="absolute inset-0" style={{ ...OCTAGRAM, background: "var(--site-bg)" }} />
            {photo("absolute inset-[4%]", OCTAGRAM)}
          </div>
        </div>
        <div className={stack}>
          {title("", { scale: 0.85 })}
          {words}
          {button()}
        </div>
      </>
    ),
    pole: (
      <div className="flex flex-1">
        <div className="flex w-[13cqw] shrink-0 flex-col px-[2.5cqw]" style={SURFACE}>
          <span className="h-5 rounded-b-sm" style={{ background: "var(--site-text)" }} />
          <span className="s-pole flex-1" style={{ "--turn": "2.5rem", animation: "none" } as CSSProperties} />
          <span className="h-5 rounded-t-sm" style={{ background: "var(--site-text)" }} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className={cn(stack, "pl-4")}>
            {title("", { room: 72 })}
            {words}
            {button()}
          </div>
          {photo("relative min-h-[44cqw] flex-1")}
        </div>
      </div>
    ),
    week: (
      <>
        <div className={stack}>
          {title("", { scale: 0.85 })}
          {words}
          {button()}
        </div>
        {photo("relative min-h-[30cqw] flex-1")}
        <div className="flex flex-col gap-1 px-5 py-3" style={PRIMARY}>
          {[0, 0, 0, 0, 0, 14, 34].map((inset, i) => (
            <span key={i} className="h-2.5" style={{ background: "var(--site-accent)", marginLeft: `${inset / 2}%`, marginRight: `${inset}%` }} />
          ))}
        </div>
      </>
    ),
    pass: (
      <div className="flex flex-1 flex-col p-3" style={SURFACE}>
        <div className="flex flex-1 flex-col overflow-hidden rounded-t-xl" style={PRIMARY}>
          {photo("relative min-h-[46cqw] flex-1")}
          <div className={stack}>
            {title("", { scale: 0.8, room: 76 })}
            {button(true)}
          </div>
        </div>
        <div className="relative min-h-[17cqw] rounded-b-xl border-t-3 border-dashed px-5 py-3" style={{ ...ACCENT, borderColor: "var(--site-surface)" }}>
          <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full" style={SURFACE} />
          <span className="absolute -top-2.5 -right-2.5 size-5 rounded-full" style={SURFACE} />
          {words}
        </div>
      </div>
    ),
    panels: (
      <div className="flex flex-1 flex-col" style={SURFACE}>
        <div className={stack}>
          {title()}
          {words}
          {button()}
        </div>
        <div className="relative min-h-[60cqw] flex-1">
          <div className="absolute top-0 left-[19.5%] h-[11%] w-[17.5%]" style={PRIMARY} />
          <div className="absolute bottom-0 left-[39%] h-[13%] w-[17.5%]" style={ACCENT} />
          <div className="absolute bottom-0 left-[78%] h-[21%] w-[22%]" style={PRIMARY} />
          {photo("absolute inset-0", STRIPS)}
        </div>
      </div>
    ),
    cloth: (
      <div className="flex flex-1 flex-col" style={PRIMARY}>
        <Trim name="cloth" scale={0.45} />
        <div className={stack}>
          {title("", { scale: 0.85 })}
          {words}
          {button(true)}
        </div>
        <div className="flex min-h-[70cqw] flex-1 items-center justify-center">
          <div className="relative size-[68cqw]">
            <Medallion className="absolute inset-0 size-full" />
            {photo("absolute inset-[15%] rounded-full")}
          </div>
        </div>
        <Trim name="cloth" scale={0.45} />
      </div>
    ),
    seal: (
      <>
        <div className="flex min-h-[74cqw] flex-1 items-center justify-center" style={SURFACE}>
          <div className="relative flex size-[66cqw] items-center justify-center rounded-full border-2" style={{ borderColor: "var(--site-primary)" }}>
            <div className="absolute inset-1.5 rounded-full border border-dashed" style={{ borderColor: "var(--site-primary)" }} />
            {photo("absolute inset-[14%] rounded-full")}
          </div>
        </div>
        <div className={stack}>
          {title("", { scale: 0.85 })}
          {words}
          {button()}
        </div>
      </>
    ),
    snapshots: (
      <div className="flex flex-1 flex-col" style={ACCENT}>
        <div className="flex flex-col items-center gap-2.5 px-5 py-4 text-center">
          {title("w-full")}
          {words}
          <div className="flex">{button()}</div>
        </div>
        <div className="relative min-h-[60cqw] flex-1">
          <div className="absolute top-[6%] right-[8%] h-[72%] w-[46%] rotate-6 p-1.5 pb-5 shadow-lg" style={{ background: "var(--site-bg)" }}>
            <span className="block size-full" style={PRIMARY} />
          </div>
          <div className="absolute top-[12%] left-[9%] h-[78%] w-[54%] -rotate-3 p-1.5 pb-5 shadow-lg" style={{ background: "var(--site-bg)" }}>
            {photo("relative size-full")}
          </div>
        </div>
      </div>
    ),
    receipt: (
      <>
        <div className={stack} style={dark ? SURFACE : PRIMARY}>
          {title("", { scale: 0.85 })}
          {button(!dark)}
        </div>
        <div className="relative flex flex-1 justify-center px-8 pb-6">
          {photo("absolute inset-0")}
          <div className="s-receipt relative w-full self-start px-4 pt-4 pb-7" style={dark ? PRIMARY : { background: "var(--site-bg)", color: "var(--site-text)" }}>
            <p className="truncate text-center text-base" style={HEADING_STYLE}>
              {name}
            </p>
            <div className="my-2 border-y border-dashed border-current py-1.5">{leaders}</div>
            {words}
          </div>
        </div>
      </>
    ),
    postcard: (
      <div className="flex flex-1 flex-col p-3" style={SURFACE}>
        <div className="s-airmail flex flex-1 flex-col p-1.5">
          <div className="flex flex-1 flex-col gap-3 p-2" style={{ background: "var(--site-bg)" }}>
            {photo("relative min-h-[50cqw] flex-1")}
            <div className="flex flex-col gap-2.5 px-2 pb-2">
              {title("", { scale: 0.85, room: 72 })}
              {words}
              {button()}
            </div>
          </div>
        </div>
      </div>
    ),
    ridge: (
      <div className="flex flex-1 flex-col" style={PRIMARY}>
        <div className="relative min-h-[72cqw] flex-1 overflow-hidden">
          {photo("absolute inset-0")}
          <svg viewBox="0 0 400 110" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-[42%] w-full">
            <path fill="var(--site-accent)" d="M0 110V60l40-24 34 20 52-40 40 30 60-34 56 44 48-22 70 34v42z" />
            <path fill="var(--site-primary)" d="M0 110V92l58-24 46 18 70-32 74 36 60-24 92 28v16z" />
          </svg>
        </div>
        <div className={stack}>
          {title()}
          {words}
          {button(true)}
        </div>
      </div>
    ),
    bubbles: (
      <>
        <div className={stack}>
          {title("", { scale: 0.9 })}
          {words}
          {button()}
        </div>
        <div className="relative min-h-[82cqw] flex-1">
          {photo("absolute right-[6cqw] bottom-[4cqw] size-[62cqw] rounded-full")}
          <span className="absolute top-[2cqw] left-[8cqw] size-[30cqw] rounded-full border-4" style={{ background: "var(--site-primary)", borderColor: "var(--site-bg)" }} />
          <span className="absolute top-0 right-[8cqw] size-[19cqw] rounded-full" style={ACCENT} />
          <span className="absolute bottom-[8cqw] left-[9cqw] size-[13cqw] rounded-full" style={ACCENT} />
        </div>
      </>
    ),
    numberplate: (
      <>
        <div className={cn(stack, "pb-[13cqw]")} style={PRIMARY}>
          {title("", { scale: 0.9 })}
          {button(true)}
        </div>
        <div className="mx-5 -mt-[9cqw] flex overflow-hidden rounded-md border-2" style={{ background: "var(--site-bg)", borderColor: "var(--site-text)" }}>
          <span className="w-[8cqw] shrink-0" style={ACCENT} />
          <span className="min-w-0 flex-1 truncate py-1 text-center font-extrabold tabular-nums" style={{ fontSize: "9.5cqw", fontStretch: "75%" }}>
            {phone || name}
          </span>
        </div>
        <div className="px-5 py-3">{words}</div>
        {photo("relative mx-5 mb-3 min-h-[40cqw] flex-1")}
      </>
    ),
    film: (
      <>
        <Trim name="film" scale={0.5} />
        <div className="flex min-h-[58cqw] flex-1 gap-1.5 pl-5" style={SURFACE}>
          {photo("relative w-[76%] shrink-0")}
          <span className="flex-1" style={ACCENT} />
        </div>
        <Trim name="film" scale={0.5} />
        <div className={stack}>
          {title()}
          {words}
          {button()}
        </div>
      </>
    ),
    spine: (
      <>
        <div className="flex min-h-[84cqw] flex-1">
          <div className="flex w-[24cqw] shrink-0 items-center justify-center overflow-hidden" style={PRIMARY}>
            <span className="rotate-180 whitespace-nowrap [writing-mode:vertical-rl]" style={{ ...HEADING_STYLE, fontSize: `min(19cqw, 82cqw / (${Math.max(name.length, 4)} * 0.66))`, lineHeight: 1 }}>
              {name}
            </span>
          </div>
          {photo("relative flex-1")}
        </div>
        <div className={stack}>
          {words}
          {button()}
        </div>
      </>
    ),
  };
}
