import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icon";

interface StateProps {
  title: string;
  description?: string;
  icon?: IconName;
  action?: ReactNode;
  className?: string;
}

function State({ title, description, icon, action, tone }: Omit<StateProps, "className"> & { tone: string }) {
  return (
    <>
      {icon && (
        <span className={cn("mb-4 flex size-11 items-center justify-center rounded-xl", tone)}>
          <Icon name={icon} className="size-5" />
        </span>
      )}
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </>
  );
}

const FRAME = "flex flex-col items-center justify-center rounded-xl px-6 py-16 text-center sm:py-20";

/** Shown when a list or area has no content yet. */
export function EmptyState({ className, ...props }: StateProps) {
  return (
    <div className={cn(FRAME, "border border-border bg-subtle", className)}>
      <State {...props} tone="bg-accent-soft text-accent" />
    </div>
  );
}

/** Shown when loading data failed. `action` is usually a retry button. */
export function ErrorState({ className, ...props }: StateProps) {
  return (
    <div role="alert" className={cn(FRAME, "border border-danger/25 bg-danger/5", className)}>
      <State icon="alert" {...props} tone="bg-danger/10 text-danger" />
    </div>
  );
}
