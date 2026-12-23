"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { Button, buttonClasses, IconButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Segmented } from "@/components/ui/segmented";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { SiteLocale } from "@/lib/domain";

export type Device = "desktop" | "mobile";
/** Clicking a part of the website, or drawing around it. */
export type PickMode = "select" | "draw";

export function EditorHeader({
  websiteId,
  businessName,
  status,
  saved,
  mode,
  onMode,
  languages,
  locale,
  onLocale,
  device,
  onDevice,
  onUndo,
  onRedo,
  onLeave,
  onPublish,
  t,
}: {
  websiteId: string;
  businessName: string;
  /** What is happening with the owner's changes, in words. */
  status: string;
  saved: boolean;
  mode: PickMode;
  /** Null while the website cannot be changed. */
  onMode: ((mode: PickMode) => void) | null;
  languages: SiteLocale[];
  locale: SiteLocale;
  onLocale: (locale: SiteLocale) => void;
  device: Device;
  onDevice: (device: Device) => void;
  /** Null when there is nothing to undo or redo. */
  onUndo: (() => void) | null;
  onRedo: (() => void) | null;
  onLeave: (event: MouseEvent<HTMLAnchorElement>) => void;
  onPublish: () => void;
  t: Messages;
}) {
  const te = t.editor;
  const language = languages.length > 1 && (
    <Segmented
      label={t.common.language}
      value={locale}
      options={languages.map((l) => ({ value: l, label: l.toUpperCase() }))}
      onChange={onLocale}
    />
  );
  return (
    <header className="border-b border-border bg-surface">
      <div className="flex h-14 items-center gap-1.5 px-2 sm:px-3 lg:h-15.5">
        <Link
          href={`/dashboard/sites/${websiteId}`}
          onClick={onLeave}
          aria-label={te.back}
          title={te.back}
          className={buttonClasses("ghost", "icon")}
        >
          <Icon name="arrow-left" className="size-4.5" />
        </Link>
        <div className="mr-auto min-w-0 leading-tight">
          <p className="truncate font-semibold">{businessName}</p>
          <p role="status" className="flex items-center gap-1 text-xs text-muted">
            {saved && <Icon name="check" className="size-3.5 text-success" />}
            <span className="truncate">{status}</span>
          </p>
        </div>

        <div className="mr-2 max-lg:hidden xl:absolute xl:left-1/2 xl:mr-0 xl:-translate-x-1/2">
          <Segmented<PickMode>
            label={te.mode.label}
            value={mode}
            disabled={!onMode}
            options={[
              { value: "select", label: <><Icon name="pointer" />{te.mode.select}</> },
              { value: "draw", label: <><Icon name="lasso" />{te.mode.draw}</> },
            ]}
            onChange={(next) => onMode?.(next)}
          />
        </div>

        {language && <div className="mr-2 max-lg:hidden">{language}</div>}
        <div role="group" aria-label={te.preview} className="flex max-lg:hidden">
          {(["desktop", "mobile"] as const).map((option) => (
            <IconButton
              key={option}
              icon={option}
              label={te[option]}
              aria-pressed={device === option}
              onClick={() => onDevice(option)}
              className="aria-pressed:text-accent"
            />
          ))}
        </div>
        <IconButton icon="undo" label={te.undo} aria-keyshortcuts="Control+Z" disabled={!onUndo} onClick={() => onUndo?.()} />
        <IconButton icon="redo" label={te.redo} aria-keyshortcuts="Control+Shift+Z" disabled={!onRedo} onClick={() => onRedo?.()} className="max-sm:hidden" />
        <Link
          href={`/preview/${websiteId}`}
          target="_blank"
          aria-label={te.preview}
          title={te.preview}
          className={cn(buttonClasses("ghost", "icon"), "max-sm:hidden")}
        >
          <Icon name="eye" className="size-4.5" />
        </Link>
        <Button onClick={onPublish} className="ml-1 lg:ml-2 lg:px-6">
          {te.publish}
        </Button>
      </div>
      {language && <div className="flex justify-center border-t border-border py-1.5 lg:hidden">{language}</div>}
    </header>
  );
}
