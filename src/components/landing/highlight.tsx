import type { ReactNode } from "react";

/** Marks the few facts a visitor should not miss. */
export function Highlight({ children }: { children: ReactNode }) {
  return (
    <strong className="rounded-sm bg-accent/15 box-decoration-clone px-1.5 py-0.5 font-semibold text-[#2b1466]">{children}</strong>
  );
}
