import { cn } from "@/lib/cn";

/** A page made of blocks: stands for a website that has no picture yet. */
export function BlockArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 68" className={cn("w-26 text-accent", className)}>
      <rect width="100" height="18" rx="3" fill="currentColor" />
      <rect y="23" width="60" height="22" rx="3" fill="currentColor" opacity={0.6} />
      <rect x="65" y="23" width="35" height="22" rx="3" fill="currentColor" opacity={0.6} />
      <rect x="0.75" y="50.75" width="98.5" height="16.5" rx="3" fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 3.5" />
    </svg>
  );
}
