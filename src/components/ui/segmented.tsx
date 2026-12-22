import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Look of a small either/or switch; also used by radio and link versions. */
export const SEGMENTED = "inline-flex shrink-0 rounded-lg bg-subtle-strong/70 p-1 text-base";
export const SEGMENT =
  "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3.5 font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-accent disabled:pointer-events-none";
export const SEGMENT_ON = "bg-surface text-foreground shadow-raised";
export const SEGMENT_OFF = "text-muted hover:text-foreground";

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode; title?: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className={SEGMENTED}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          aria-pressed={option.value === value}
          aria-label={option.title}
          title={option.title}
          onClick={() => onChange(option.value)}
          className={cn(SEGMENT, option.value === value ? SEGMENT_ON : SEGMENT_OFF)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
