import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icon";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-accent-foreground shadow-raised hover:bg-accent-hover disabled:bg-subtle-strong disabled:text-muted disabled:shadow-none",
  secondary: "border border-border-strong bg-surface text-foreground shadow-raised hover:bg-subtle disabled:opacity-50",
  ghost: "text-foreground hover:bg-subtle-strong/60 disabled:opacity-50",
  danger: "bg-danger text-white shadow-raised hover:bg-danger/90 disabled:opacity-50",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm",
  md: "h-11 px-4.5 text-base",
  lg: "h-12 px-6 text-[17px]",
  icon: "size-10 text-sm",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md"): string {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-colors duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "disabled:pointer-events-none",
    VARIANTS[variant],
    SIZES[size],
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export function Button({
  variant,
  size,
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClasses(variant, size), className)}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

/** A square button with only an icon; the label is its accessible name and tooltip. */
export function IconButton({
  icon,
  label,
  variant = "ghost",
  ...props
}: Omit<ButtonProps, "children" | "size" | "aria-label" | "title" | "loading"> & { icon: IconName; label: string }) {
  return (
    <Button variant={variant} size="icon" aria-label={label} title={label} {...props}>
      <Icon name={icon} className="size-5" />
    </Button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}
