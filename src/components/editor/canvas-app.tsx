"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/ui/icon";
import { messagesFor } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import type { WebsiteContent } from "@/lib/site/content-schema";
import type { RenderContext } from "@/site/render-context";
import { Site } from "@/site/site";
import { historyShortcut, isTrusted, nodesInBox, outlineOf, type Box, type FromCanvas, type NodeAction, type NodeToolbar, type Point, type ToCanvas } from "./messages";

const OUTLINE_CSS = `
[data-editor-hover] { outline: 2px dashed rgb(107 63 214 / 0.6); outline-offset: -2px; cursor: pointer; }
[data-editor-selected] { outline: 2px solid rgb(107 63 214) !important; outline-offset: -2px; }
[data-editor-changed] { outline: 2px solid rgb(22 163 74) !important; outline-offset: -2px; background-image: linear-gradient(rgb(22 163 74 / 0.06), rgb(22 163 74 / 0.06)); }
`;

function post(message: FromCanvas) {
  window.parent.postMessage(message, window.location.origin);
}

function mark(attribute: string, ids: string[]) {
  document.querySelectorAll(`[${attribute}]`).forEach((el) => el.removeAttribute(attribute));
  for (const id of ids) document.querySelector(`[data-node-id="${CSS.escape(id)}"]`)?.setAttribute(attribute, "");
}

/** Every editable node on the page with its position and the nodes it sits inside. */
function pageNodes() {
  return [...document.querySelectorAll<HTMLElement>("[data-node-id]")].map((el) => {
    const parentIds: string[] = [];
    for (let p = el.parentElement?.closest<HTMLElement>("[data-node-id]"); p; p = p.parentElement?.closest<HTMLElement>("[data-node-id]")) {
      parentIds.push(p.dataset.nodeId!);
    }
    return { id: el.dataset.nodeId!, rect: el.getBoundingClientRect(), parentIds };
  });
}

/** A drawn outline, in page coordinates, and the parts it was about. */
interface Drawing {
  points: Point[];
  nodeIds: string[];
}

const pathOf = (points: Point[]) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`;

function LassoLine({ points, closed }: { points: Point[]; closed?: boolean }) {
  const d = pathOf(points) + (closed ? "Z" : "");
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d={d} fill="var(--accent)" fillOpacity={0.1} stroke="#fff" strokeWidth={8} />
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth={4} />
    </g>
  );
}

/** Full-page layer for drawing around a part of the site; reports the nodes inside the outline. */
function DrawLayer({ onDrawn }: { onDrawn: (drawing: Drawing) => void }) {
  const [points, setPoints] = useState<Point[] | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && post({ type: "saiti:area", nodeIds: null });
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const boxOf = (drawn: Point[]): Box => {
    const xs = drawn.map((p) => p.x);
    const ys = drawn.map((p) => p.y);
    return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
  };

  return (
    <div
      data-draw-layer
      className="fixed inset-0 z-[2147483647] cursor-crosshair touch-none"
      // Dragging must not highlight the text underneath.
      onMouseDown={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setPoints([{ x: e.clientX, y: e.clientY }]);
      }}
      onPointerMove={(e) => points && setPoints([...points, { x: e.clientX, y: e.clientY }])}
      onPointerCancel={() => setPoints(null)}
      onPointerUp={() => {
        if (!points) return;
        setPoints(null);
        const box = boxOf(points);
        const nodeIds = nodesInBox(box, pageNodes());
        if (!nodeIds.length) return;
        onDrawn({ points: outlineOf(points, box).map((p) => ({ x: p.x + window.scrollX, y: p.y + window.scrollY })), nodeIds });
        post({ type: "saiti:area", nodeIds });
      }}
    >
      {points && (
        <svg aria-hidden className="size-full">
          <LassoLine points={points} />
        </svg>
      )}
    </div>
  );
}

const ACTION_ICON: Record<NodeAction, IconName> = { ask: "assistant", edit: "edit", up: "arrow-up", down: "arrow-down", remove: "trash" };

/** Quick actions beside the selected part. */
function Toolbar({ toolbar, content }: { toolbar: NodeToolbar; content: WebsiteContent }) {
  const bar = useRef<HTMLDivElement>(null);
  const { nodeId, label, actions, scale } = toolbar;

  useLayoutEffect(() => {
    function place() {
      const node = document.querySelector(`[data-node-id="${CSS.escape(nodeId)}"]`);
      const el = bar.current;
      if (!el) return;
      el.style.visibility = node ? "visible" : "hidden";
      if (!node) return;
      const rect = node.getBoundingClientRect();
      const { width, height } = el.getBoundingClientRect();
      const onScreen = rect.bottom > 0 && rect.top < window.innerHeight;
      // Above the part; for a part that starts above the screen, at the top of what is visible.
      const top = rect.top - height - 8 / scale;
      el.style.top = `${Math.max(top, onScreen ? 8 : -window.scrollY + 8) + window.scrollY}px`;
      el.style.left = `${Math.max(8, Math.min(rect.left, document.documentElement.clientWidth - width - 8))}px`;
    }
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [nodeId, scale, content, actions.length, label]);

  return (
    <div
      ref={bar}
      data-editor-toolbar
      role="toolbar"
      aria-label={label}
      style={{ transform: `scale(${1 / scale})` }}
      className="absolute z-[2147483646] flex w-max origin-top-left items-center gap-0.5 rounded-lg bg-foreground p-1 font-sans text-sm text-white shadow-floating"
    >
      <span className="max-w-48 truncate px-2 text-white/75 max-sm:hidden">{label}</span>
      {actions.map(({ action, label: name, disabled }) => (
        <button
          key={action}
          type="button"
          disabled={disabled}
          aria-label={name}
          title={name}
          onClick={() => post({ type: "saiti:action", nodeId, action })}
          className={cn(
            "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 font-medium transition-colors duration-150",
            "hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          <Icon name={ACTION_ICON[action]} />
          {(action === "ask" || action === "edit") && name}
        </button>
      ))}
    </div>
  );
}

/**
 * The site as rendered inside the editor's iframe. Links, buttons and forms
 * do nothing here: a click selects the nearest editable node instead.
 */
export function CanvasApp({ initial }: { initial: RenderContext }) {
  const [content, setContent] = useState(initial.content);
  const [locale, setLocale] = useState(initial.locale);
  const [marks, setMarks] = useState<{ selected: string[]; changed: string[] }>({ selected: [], changed: [] });
  const [drawing, setDrawing] = useState(false);
  const [toolbar, setToolbar] = useState<NodeToolbar | null>(null);
  const [drawn, setDrawn] = useState<Drawing | null>(null);
  // The outline stays for as long as the editor works on the parts it was drawn around.
  const outline = drawn && drawn.nodeIds.join() === marks.selected.join() ? drawn : null;
  const scrolledTo = useRef<string | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent<ToCanvas>) {
      if (!isTrusted(event, window.parent)) return;
      const data = event.data;
      if (data.type === "saiti:content") {
        setContent(data.content);
        // The page may have moved underneath; the parts keep their own outlines.
        setDrawn(null);
      }
      else if (data.type === "saiti:marks") setMarks({ selected: data.selected, changed: data.changed });
      else if (data.type === "saiti:locale") setLocale(data.locale);
      else if (data.type === "saiti:draw") setDrawing(data.active);
      else if (data.type === "saiti:toolbar") setToolbar(data.toolbar);
    }
    // Only another width lays the page out anew; the phone panel changes the height.
    let width = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== width) setDrawn(null);
      width = window.innerWidth;
    };
    window.addEventListener("message", onMessage);
    window.addEventListener("resize", onResize);
    post({ type: "saiti:ready" });
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    const nodeAt = (target: EventTarget | null) =>
      target instanceof Element ? (target.closest("[data-node-id]") as HTMLElement | null) : null;

    function onClick(event: MouseEvent) {
      if (event.target instanceof Element && event.target.closest("[data-editor-toolbar]")) return;
      event.preventDefault();
      event.stopPropagation();
      // The click that ends a drawn area is not a selection.
      if (event.target instanceof Element && event.target.closest("[data-draw-layer]")) return;
      const id = nodeAt(event.target)?.dataset.nodeId ?? null;
      scrolledTo.current = id;
      setMarks((m) => ({ ...m, selected: id ? [id] : [] }));
      post({ type: "saiti:select", nodeId: id });
    }
    let hovered: HTMLElement | null = null;
    function onOver(event: MouseEvent) {
      const node = nodeAt(event.target);
      if (node === hovered) return;
      hovered?.removeAttribute("data-editor-hover");
      node?.setAttribute("data-editor-hover", "");
      hovered = node;
    }
    const block = (event: Event) => event.preventDefault();
    function onKey(event: KeyboardEvent) {
      const direction = historyShortcut(event);
      if (!direction) return;
      event.preventDefault();
      post({ type: "saiti:history", direction });
    }
    document.addEventListener("click", onClick, true);
    document.addEventListener("mouseover", onOver);
    document.addEventListener("submit", block, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("submit", block, true);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // Outline marked nodes, and bring the first one into view when the editor chose it.
  useEffect(() => {
    mark("data-editor-selected", outline ? [] : marks.selected);
    mark("data-editor-changed", marks.changed);
    const first = marks.changed[0] ?? marks.selected[0];
    if (!first || outline || first === scrolledTo.current) return;
    scrolledTo.current = first;
    const node = document.querySelector(`[data-node-id="${CSS.escape(first)}"]`);
    if (!node) return;
    const rect = node.getBoundingClientRect();
    // Enough of it must show from its beginning, where its heading is.
    if (rect.top < 0 || rect.top > window.innerHeight * 0.7) {
      node.scrollIntoView({ block: rect.height < window.innerHeight * 0.8 ? "center" : "start", behavior: "smooth" });
    }
  }, [marks, content, outline]);

  return (
    <>
      <style>{OUTLINE_CSS}</style>
      <Site ctx={{ ...initial, content, locale, t: messagesFor(locale) }} />
      {toolbar && !drawing && <Toolbar toolbar={toolbar} content={content} />}
      {outline && (
        <svg aria-hidden className="pointer-events-none absolute top-0 left-0 z-[2147483645] size-px overflow-visible">
          <LassoLine points={outline.points} closed />
        </svg>
      )}
      {drawing && <DrawLayer onDrawn={setDrawn} />}
    </>
  );
}
