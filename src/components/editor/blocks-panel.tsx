"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { SectionType, WebsiteContent } from "@/lib/site/content-schema";
import { addableSections, canMove, canRemove, moveNode, moveSectionTo } from "@/lib/site/nodes";

/** The page as a list of its sections: choose one, drag it to a new place, or add another. */
export function BlocksPanel({
  content,
  active,
  hasError,
  disabled,
  onSelect,
  onChange,
  onAdd,
  t,
}: {
  content: WebsiteContent;
  /** Ids of the sections that are being worked on. */
  active: string[];
  hasError: (sectionIndex: number) => boolean;
  disabled: boolean;
  onSelect: (sectionId: string) => void;
  onChange: (content: WebsiteContent) => void;
  onAdd: (type: SectionType) => void;
  t: Messages;
}) {
  const te = t.editor;
  const names = t.generation.sectionNames;
  const list = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const [adding, setAdding] = useState(false);
  const addable = addableSections(content);

  /** Follows the pointer to the closest row the section may move to. */
  function onDrag(event: PointerEvent) {
    if (!drag || !list.current) return;
    let to = drag.from;
    let closest = Infinity;
    for (const [i, row] of [...list.current.children].entries()) {
      if (!canRemove(content, { kind: "section", sectionIndex: i })) continue;
      const rect = row.getBoundingClientRect();
      const distance = Math.abs(event.clientY - (rect.top + rect.height / 2));
      if (distance < closest) [closest, to] = [distance, i];
    }
    setDrag({ from: drag.from, to });
  }

  function onKey(event: KeyboardEvent, sectionIndex: number) {
    const direction = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : null;
    const loc = { kind: "section" as const, sectionIndex };
    if (!direction) return;
    event.preventDefault();
    if (canMove(content, loc, direction)) onChange(moveNode(content, loc, direction));
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-semibold">{te.blocks}</h2>
      <ul ref={list} className="flex flex-col gap-1.5">
        {content.sections.map((section, i) => {
          const name = names[section.type];
          const movable = canRemove(content, { kind: "section", sectionIndex: i });
          const target = drag && drag.to === i && drag.from !== i;
          return (
            <li
              key={section.id}
              className={cn(
                "relative flex h-11 items-center rounded-lg transition-colors duration-150",
                active.includes(section.id) ? "bg-accent-soft text-accent" : "bg-subtle hover:bg-subtle-strong",
                drag?.from === i && "opacity-50",
              )}
            >
              {target && <span aria-hidden className={cn("absolute inset-x-0 h-0.5 rounded-full bg-accent", drag.from < i ? "-bottom-1" : "-top-1")} />}
              {movable ? (
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={format(te.moveBlock, { name })}
                  title={format(te.moveBlock, { name })}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDrag({ from: i, to: i });
                  }}
                  onPointerMove={onDrag}
                  onPointerUp={() => {
                    if (drag) onChange(moveSectionTo(content, drag.from, drag.to));
                    setDrag(null);
                  }}
                  onPointerCancel={() => setDrag(null)}
                  onKeyDown={(e) => onKey(e, i)}
                  className="flex h-full w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing disabled:pointer-events-none disabled:opacity-40"
                >
                  <Icon name="grip" className="[&_path]:stroke-[3]" />
                </button>
              ) : (
                <span className="w-3 shrink-0" />
              )}
              <button
                type="button"
                aria-pressed={active.includes(section.id)}
                onClick={() => onSelect(section.id)}
                className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg pr-3 text-left text-[15px] font-medium focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="truncate">{name}</span>
                {hasError(i) && <Icon name="alert" className="ml-auto text-danger" />}
              </button>
            </li>
          );
        })}
      </ul>
      {addable.length > 0 && (
        <Button variant="ghost" size="sm" disabled={disabled} onClick={() => setAdding(true)} className="self-start px-3 enabled:text-accent">
          <Icon name="plus" />
          {te.addBlock}
        </Button>
      )}

      <Dialog open={adding} onClose={() => setAdding(false)} labelledBy="add-block-title">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <h2 id="add-block-title" className="text-lg font-semibold">
              {te.addBlock}
            </h2>
            <IconButton icon="close" label={te.closePanel} onClick={() => setAdding(false)} className="-my-2 -mr-2" />
          </div>
          <p className="mt-1 text-sm text-muted">{te.addBlockText}</p>
          <ul className="mt-5 grid grid-cols-2 gap-2">
            {addable.map((type) => (
              <li key={type}>
                <button
                  type="button"
                  onClick={() => {
                    setAdding(false);
                    onAdd(type);
                  }}
                  className="flex min-h-11 w-full cursor-pointer items-center rounded-lg bg-subtle px-3 py-2 text-left text-[15px] font-medium transition-colors duration-150 hover:bg-accent-soft hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {names[type]}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Dialog>
    </div>
  );
}
