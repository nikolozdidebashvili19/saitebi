import { cn } from "@/lib/cn";

/** How much of an allowance is used. */
export function Meter({ label, value, used, limit }: { label: string; value: string; used: number; limit: number }) {
  const share = limit > 0 ? Math.min(used / limit, 1) : 1;
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-x-3">
        <span className="text-muted">{label}</span>
        <span className="font-medium tabular-nums">{value}</span>
      </div>
      <div
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-subtle-strong"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-valuenow={used}
      >
        <div className={cn("h-full rounded-full", share >= 0.9 ? "bg-warning" : "bg-accent")} style={{ width: `${share * 100}%` }} />
      </div>
    </div>
  );
}
