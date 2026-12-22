import { cn } from "@/lib/cn";
import { Icon } from "./icon";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "accent";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-subtle-strong/70 text-muted",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-danger/10 text-danger",
  accent: "bg-accent-soft text-accent",
};

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm leading-tight font-medium whitespace-nowrap",
        TONES[tone],
      )}
    >
      {tone === "success" && <Icon name="check" />}
      {children}
    </span>
  );
}
