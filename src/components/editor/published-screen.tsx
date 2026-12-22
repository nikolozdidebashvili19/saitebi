"use client";

import { useRef, useState } from "react";
import { SiteThumbnail } from "@/components/dashboard/site-thumbnail";
import { Highlight } from "@/components/landing/highlight";
import { Button, buttonClasses, IconButton } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import type { Messages } from "@/i18n/types";

/** Shown once, right after a website first goes online. */
export function PublishedScreen({
  websiteId,
  businessName,
  url,
  freeUntil,
  onClose,
  titleId,
  t,
}: {
  websiteId: string;
  businessName: string;
  url: string;
  /** "Free month until …", while the trial runs. */
  freeUntil: string | null;
  onClose: () => void;
  titleId: string;
  t: Messages;
}) {
  const tp = t.publishing;
  const address = useRef<HTMLSpanElement>(null);
  const [copied, setCopied] = useState(false);
  // This screen only ever renders in the browser, after a click.
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Copying is not allowed here: select the address so it can be copied by hand.
      if (address.current) window.getSelection()?.selectAllChildren(address.current);
    }
  }

  return (
    <div className="flex min-h-full flex-col gap-6 p-5 sm:p-7">
      <IconButton icon="close" label={t.editor.closePanel} onClick={onClose} className="-mt-1 -ml-2 self-start" />
      <h2 id={titleId} className="-mt-3 text-[28px] leading-tight font-semibold text-balance">
        {tp.onlineTitle}
      </h2>
      <SiteThumbnail websiteId={websiteId} className="aspect-[4/3] w-full rounded-xl shadow-floating" />
      <div className="flex items-center gap-2 rounded-lg bg-subtle py-1.5 pr-1.5 pl-4">
        <span ref={address} className="min-w-0 flex-1 font-medium break-all">
          {url.replace(/^https?:\/\//, "")}
        </span>
        <Button variant="secondary" size="sm" onClick={copy}>
          <Icon name={copied ? "check" : "copy"} />
          <span role="status">{copied ? tp.copied : tp.copy}</span>
        </Button>
      </div>
      {freeUntil && (
        <p>
          <Highlight>{freeUntil}</Highlight>
        </p>
      )}
      <div className="mt-auto flex flex-col gap-2.5">
        <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClasses("primary", "lg")}>
          {t.dashboard.openSite}
        </a>
        {canShare && (
          // Closing the share sheet without choosing rejects; that is not an error.
          <Button variant="secondary" size="lg" onClick={() => void navigator.share({ title: businessName, url }).catch(() => undefined)}>
            <Icon name="share" />
            {tp.share}
          </Button>
        )}
      </div>
    </div>
  );
}
