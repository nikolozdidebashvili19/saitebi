import type { SiteLocale } from "@/lib/domain";
import type { WebsiteContent } from "@/lib/site/content-schema";
import type { ApiErrorBody } from "@/server/api";

/** Messages between the editor and its canvas iframe (same origin only). */
export type ToCanvas =
  | { type: "saiti:content"; content: WebsiteContent }
  /** Outlined nodes: the selection, and what an AI proposal changed. */
  | { type: "saiti:marks"; selected: string[]; changed: string[] }
  | { type: "saiti:locale"; locale: SiteLocale }
  /** Turns area drawing on or off. */
  | { type: "saiti:draw"; active: boolean }
  /** Buttons shown beside the selected node; null hides them. */
  | { type: "saiti:toolbar"; toolbar: NodeToolbar | null };

export type NodeAction = "ask" | "edit" | "up" | "down" | "remove";

export interface NodeToolbar {
  nodeId: string;
  /** Name of the selected part. */
  label: string;
  actions: { action: NodeAction; label: string; disabled?: boolean }[];
  /** The canvas may be shown scaled down; the toolbar keeps its real size. */
  scale: number;
}

export type FromCanvas =
  | { type: "saiti:ready" }
  | { type: "saiti:select"; nodeId: string | null }
  | { type: "saiti:action"; nodeId: string; action: NodeAction }
  /** An undo or redo shortcut pressed while the canvas has focus. */
  | { type: "saiti:history"; direction: "undo" | "redo" }
  /** Nodes inside a drawn area; null when drawing was cancelled. */
  | { type: "saiti:area"; nodeIds: string[] | null };

/** Details of a refused editor request. */
export function errorDetails(body: ApiErrorBody | null): { reason?: string; instruction?: string[] } {
  return (body?.error.details ?? {}) as { reason?: string; instruction?: string[] };
}

/** Ctrl/Cmd+Z, and Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y. */
export function historyShortcut(e: KeyboardEvent): "undo" | "redo" | null {
  if (!(e.ctrlKey || e.metaKey)) return null;
  const key = e.key.toLowerCase();
  if (key === "z") return e.shiftKey ? "redo" : "undo";
  return key === "y" ? "redo" : null;
}

/** Accepts a message only from this origin and the expected window. */
export function isTrusted(event: MessageEvent, expectedSource: MessageEventSource | null): boolean {
  return event.origin === window.location.origin && expectedSource !== null && event.source === expectedSource;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Point {
  x: number;
  y: number;
}

/** The drawn line itself, or its box when the line encloses almost nothing (a straight drag from corner to corner). */
export function outlineOf(points: Point[], box: Box): Point[] {
  const enclosed = Math.abs(points.reduce((sum, p, i) => sum + p.x * points[(i + 1) % points.length].y - points[(i + 1) % points.length].x * p.y, 0)) / 2;
  if (enclosed >= area(box) * 0.2) return points;
  return [
    { x: box.left, y: box.top },
    { x: box.right, y: box.top },
    { x: box.right, y: box.bottom },
    { x: box.left, y: box.bottom },
  ];
}

const area = (b: Box) => Math.max(0, b.right - b.left) * Math.max(0, b.bottom - b.top);
const overlap = (a: Box, b: Box) =>
  area({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });

/** At most this many parts can be selected at once (matches the API). */
export const MAX_SELECTION = 20;

/**
 * Picks the parts of the page a drawn box is about: nodes mostly inside the
 * box (a covered section wins over its own items), or, when the box sits
 * inside one large part, the smallest part that contains most of the box.
 */
export function nodesInBox(box: Box, nodes: { id: string; rect: Box; parentIds: string[] }[]): string[] {
  if (area(box) < 64) return [];
  const covered = nodes.filter((n) => area(n.rect) > 0 && overlap(n.rect, box) / area(n.rect) >= 0.5);
  const ids = new Set(covered.map((n) => n.id));
  const outer = covered.filter((n) => !n.parentIds.some((p) => ids.has(p))).map((n) => n.id);
  if (outer.length) return outer.slice(0, MAX_SELECTION);

  const containing = nodes
    .filter((n) => overlap(n.rect, box) / area(box) >= 0.6)
    .sort((a, b) => area(a.rect) - area(b.rect));
  return containing.length ? [containing[0].id] : [];
}
