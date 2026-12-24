import type { CSSProperties } from "react";
import type { Trim as TrimName } from "@/lib/site/content-schema";
import { cn } from "@/lib/cn";

/** One color of a pattern: the shapes drawn in it. */
interface Ink {
  color: string;
  shapes: string;
}

interface Pattern {
  /** Size of one repeat, in px. */
  tile: [width: number, height: number];
  ground: string;
  inks: Ink[];
}

const BG = "var(--site-bg)";
const SURFACE = "var(--site-surface)";
const TEXT = "var(--site-text)";
const PRIMARY = "var(--site-primary)";
const ON_PRIMARY = "var(--site-primary-text)";
const ACCENT = "var(--site-accent)";

/** The same shape turned around a point several times, like petals. */
function around(count: number, [x, y]: [number, number], shape: string): string {
  return Array.from({ length: count }, (_, i) => `<g transform="rotate(${(360 / count) * i} ${x} ${y})">${shape}</g>`).join("");
}

const petal = (x: number, y: number) => `<path d="M${x} ${y - 4}q-5-6 0-13q5 7 0 13z"/>`;
const leaf = (x: number, y: number, turn: number) => `<path transform="rotate(${turn} ${x} ${y})" d="M${x} ${y}q-4.5-6 0-13q4.5 7 0 13z"/>`;
/** A star of two squares, as on the tiled front of the old sulphur baths. */
const star = (x: number, y: number, half: number) =>
  `<rect x="${x - half}" y="${y - half}" width="${half * 2}" height="${half * 2}"/><rect x="${x - half}" y="${y - half}" width="${half * 2}" height="${half * 2}" transform="rotate(45 ${x} ${y})"/>`;

/**
 * Two ribbons of three threads plaited over and under each other, as carved in stone around old church windows.
 * Drawn in white on black, so that each ribbon can hide the one beneath it.
 */
const PLAIT = (() => {
  const wave = (from: number, to: number) => `M-28 ${to}C-17 ${to} -11 ${from} 0 ${from}S17 ${to} 28 ${to}S45 ${from} 56 ${from}S73 ${to} 84 ${to}`;
  const ribbon = (d: string) => [["#000", 19], ["#fff", 14], ["#000", 11.4], ["#fff", 5.2], ["#000", 2.6]].map(([color, width]) => `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`).join("");
  const [first, second] = [wave(17, 47), wave(47, 17)];
  return `<clipPath id="c"><path d="M28 0h28v64H28z"/></clipPath><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="56" height="64"><g fill="none">${ribbon(second)}${ribbon(first)}<g clip-path="url(#c)">${ribbon(second)}</g></g><path fill="#fff" d="M0 1h56v1.500H0zM0 61.500h56v1.500H0zM0 29l3 3l-3 3zM56 29l-3 3l3 3zM28 28.500l3.500 3.500l-3.500 3.500l-3.500-3.500z"/></mask><path mask="url(#m)" d="M0 0h56v64H0z"/>`;
})();

const PATTERNS: Record<TrimName, Pattern> = {
  // The edge of a Georgian blue tablecloth: flowers and trees between two rows of teeth.
  cloth: {
    tile: [88, 72],
    ground: PRIMARY,
    inks: [
      {
        color: ON_PRIMARY,
        shapes: `<path d="M0 0h88v3H0zM0 69h88v3H0z"/><path d="M0 3l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7zM0 69l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7l5.5-7l5.5 7z"/>${around(8, [22, 36], petal(22, 36))}<circle cx="22" cy="36" r="2.5"/><path d="M65.2 18h1.600v36h-1.600z"/>${[28, 38, 48].map((y) => leaf(66, y, 48) + leaf(66, y, -48)).join("")}<path d="M66 13l3 5l-3 5l-3-5z"/><circle cx="44" cy="36" r="2"/><circle cx="0" cy="36" r="2"/><circle cx="88" cy="36" r="2"/>`,
      },
    ],
  },
  // Glazed tiles with eight-pointed stars.
  mosaic: {
    tile: [56, 56],
    ground: PRIMARY,
    inks: [
      { color: SURFACE, shapes: `${star(28, 28, 13)}<path d="M0 0h7L0 7zM56 0v7l-7-7zM0 56v-7l7 7zM56 56h-7l7-7z"/>` },
      { color: PRIMARY, shapes: star(28, 28, 10) },
      { color: ACCENT, shapes: star(28, 28, 5.5) },
    ],
  },
  // A barber's pole lying on its side.
  stripe: {
    tile: [72, 28],
    ground: BG,
    inks: [
      { color: PRIMARY, shapes: `<path d="M0 28L18 0h18L18 28z"/>` },
      { color: TEXT, shapes: `<path d="M36 28L54 0h18L54 28z"/>` },
    ],
  },
  // The torn end of a till receipt.
  zigzag: { tile: [20, 12], ground: PRIMARY, inks: [{ color: BG, shapes: `<path d="M0 0h20L10 12z"/>` }] },
  // The holes along a roll of film.
  film: { tile: [36, 28], ground: SURFACE, inks: [{ color: BG, shapes: `<rect x="9" y="7" width="18" height="14" rx="3"/>` }] },
  // The line a ticket is torn along.
  ticket: { tile: [22, 22], ground: PRIMARY, inks: [{ color: ACCENT, shapes: `<circle cx="11" cy="11" r="4"/>` }] },
  airmail: {
    tile: [84, 16],
    ground: BG,
    inks: [
      { color: PRIMARY, shapes: `<path d="M8 16L16 0h20l-8 16z"/>` },
      { color: ACCENT, shapes: `<path d="M50 16L58 0h20l-8 16z"/>` },
    ],
  },
  // Two mountain ranges, one behind the other.
  ridge: {
    tile: [640, 84],
    ground: BG,
    inks: [
      { color: ACCENT, shapes: `<path d="M0 84V52l58-26l40 18l66-40l52 34l38-14l72 36l64-46l70 38l44-22l66 30l70-10V84z"/>` },
      { color: PRIMARY, shapes: `<path d="M0 84V72l74-24l52 18l60-28l90 34l62-20l80 24l72-34l66 26l84-4V84z"/>` },
    ],
  },
  // A finish-line flag.
  check: { tile: [32, 32], ground: BG, inks: [{ color: TEXT, shapes: `<path d="M0 0h16v32h16V16H0z"/>` }] },
  bubbles: {
    tile: [180, 56],
    ground: BG,
    inks: [
      { color: PRIMARY, shapes: `<circle cx="24" cy="30" r="14"/><circle cx="122" cy="18" r="6"/>` },
      { color: ACCENT, shapes: `<circle cx="58" cy="18" r="8"/><circle cx="152" cy="34" r="17"/>` },
      { color: SURFACE, shapes: `<circle cx="92" cy="34" r="17"/>` },
    ],
  },
  // The edge of a paper doily.
  scallop: { tile: [40, 22], ground: BG, inks: [{ color: ACCENT, shapes: `<path d="M0 22V20a20 20 0 0 1 40 0v2z"/>` }] },
  // Ropes and posts: bars of three widths.
  bars: {
    tile: [120, 20],
    ground: PRIMARY,
    inks: [{ color: ACCENT, shapes: `<path d="M0 0h34v20H0zM62 0h14v20H62zM100 0h5v20h-5z"/>` }],
  },
  // The hour marks of a ruler.
  ticks: { tile: [80, 26], ground: PRIMARY, inks: [{ color: ACCENT, shapes: `<path d="M0 0h3v26H0zM20 14h2v12h-2zM40 8h2v18h-2zM60 14h2v12h-2z"/>` }] },
  // A grapevine, as carved on old cellar doors.
  vine: {
    tile: [120, 56],
    ground: SURFACE,
    inks: [
      { color: PRIMARY, shapes: `<path d="M0 28q30-30 60 0t60 0v2.500q-30 30-60 0t-60 0z"/>${leaf(30, 16, 20)}${leaf(30, 16, -40)}${leaf(90, 42, 160)}${leaf(90, 42, 220)}` },
      {
        color: ACCENT,
        shapes: [[24, 26], [31, 26], [38, 26], [27.5, 32], [34.5, 32], [31, 38], [84, 18], [91, 18], [98, 18], [87.5, 24], [94.5, 24], [91, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.3"/>`).join(""),
      },
    ],
  },
  // A strip from a color chart.
  swatches: {
    tile: [400, 24],
    ground: PRIMARY,
    inks: [
      { color: "color-mix(in oklab, var(--site-primary) 75%, var(--site-accent))", shapes: `<path d="M80 0h80v24H80z"/>` },
      { color: "color-mix(in oklab, var(--site-primary) 50%, var(--site-accent))", shapes: `<path d="M160 0h80v24h-80z"/>` },
      { color: "color-mix(in oklab, var(--site-primary) 25%, var(--site-accent))", shapes: `<path d="M240 0h80v24h-80z"/>` },
      { color: ACCENT, shapes: `<path d="M320 0h80v24h-80z"/>` },
    ],
  },
  // A carved plait.
  braid: { tile: [56, 64], ground: PRIMARY, inks: [{ color: ACCENT, shapes: PLAIT }] },
  // The edge of a workshop door.
  hazard: { tile: [56, 28], ground: BG, inks: [{ color: PRIMARY, shapes: `<path d="M0 28L28 0h28L28 28z"/>` }] },
  // Teeth of a comb hanging from its spine.
  comb: { tile: [18, 44], ground: BG, inks: [{ color: PRIMARY, shapes: `<path d="M0 0h18v12H0zM4 10h10v24q-1 9-5 9t-5-9z"/>` }] },
  // Sawn edging under the roof of a wooden balcony.
  lace: { tile: [48, 40], ground: BG, inks: [{ color: PRIMARY, shapes: `<path fill-rule="evenodd" d="M0 0h48v14q-4 14-14 12q-2 8-10 14q-8-6-10-14Q4 28 0 14zM24 12a6 6 0 1 0 .1 0zM4 6a3 3 0 1 0 .1 0zM44 6a3 3 0 1 0 .1 0z"/>` }] },
  // A row of milk teeth.
  teeth: { tile: [44, 34], ground: ACCENT, inks: [{ color: BG, shapes: `<path d="M2 0h40v18q-2 14-12 14H14Q4 32 2 18z"/>` }] },
};

const image = (width: number, height: number, shapes: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${shapes}</svg>`)}")`;

/** A pattern in the website's own colors, filling its positioned parent. Upright, it runs down the page. */
export function PatternFill({ name, scale = 1, upright = false }: { name: TrimName; scale?: number; upright?: boolean }) {
  const { tile: flat, ground, inks } = PATTERNS[name];
  const tile: Pattern["tile"] = upright ? [flat[1], flat[0]] : flat;
  const drawn = (shapes: string) => image(...tile, upright ? `<g transform="matrix(0 1 1 0 0 0)">${shapes}</g>` : shapes);
  return (
    <div aria-hidden className="absolute inset-0" style={{ background: ground }}>
      {inks.map((ink) => (
        <div
          key={ink.shapes}
          className="absolute inset-0"
          style={{ background: ink.color, maskImage: drawn(ink.shapes), maskSize: `${tile[0] * scale}px ${tile[1] * scale}px`, maskPosition: "top center" } as CSSProperties}
        />
      ))}
    </div>
  );
}

/** One row of a pattern across the page. */
export function Trim({ name, scale = 1, className }: { name: TrimName; scale?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("relative overflow-hidden", className)} style={{ height: PATTERNS[name].tile[1] * scale }}>
      <PatternFill name={name} scale={scale} />
    </div>
  );
}

/** The flower ring in the middle of a tablecloth, drawn around a round photo. */
export function Medallion({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 200" fill="currentColor" className={className}>
      {Array.from({ length: 32 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 11.25} 100 100)`}>
          {i % 2 ? (
            <>
              <path d="M99.5 4h1v18h-1zM100 14q-5-1-5-6q5 1 5 6zM100 14q5-1 5-6q-5 1-5 6z" />
              <circle cx="100" cy="3" r="1.4" />
            </>
          ) : (
            <path d="M100 21q-7-8 0-17q7 9 0 17z" />
          )}
          <circle cx="100" cy="25.5" r="1.1" />
        </g>
      ))}
    </svg>
  );
}
