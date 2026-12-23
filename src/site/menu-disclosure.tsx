"use client";

import type { ReactNode } from "react";

/** The menu on narrow screens. A native disclosure, so it opens without JavaScript; choosing a link closes it. */
export function MenuDisclosure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details
      className="s-details lg:hidden"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a")) event.currentTarget.open = false;
      }}
    >
      <summary className="s-btn s-btn-secondary min-h-11 px-4 py-2 text-sm">{label}</summary>
      <div className="s-panel s-border absolute inset-x-0 top-full max-h-[80dvh] overflow-y-auto border-b bg-[var(--site-bg)] px-5 pt-3 pb-7 text-[var(--site-text)] sm:px-8">
        {children}
      </div>
    </details>
  );
}
