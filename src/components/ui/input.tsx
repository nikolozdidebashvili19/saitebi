import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

/** Look of every text field and select. */
export const FIELD =
  "w-full rounded-lg border border-border-strong bg-surface px-3.5 text-base text-foreground " +
  "placeholder:text-muted transition-[border-color,box-shadow] duration-150 focus:border-accent focus:outline-none " +
  "focus:ring-3 focus:ring-accent/15 aria-invalid:border-danger disabled:bg-subtle disabled:text-muted";

interface FieldWrapperProps {
  label: string;
  hint?: string;
  error?: string;
  id: string;
  children: React.ReactNode;
}

function FieldWrapper({ label, hint, error, id, children }: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-sm text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

interface CommonProps {
  label: string;
  hint?: string;
  error?: string;
}

function describedBy(id: string, error?: string, hint?: string) {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

export function Input({
  label,
  hint,
  error,
  id: idProp,
  className,
  ...props
}: CommonProps & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldWrapper label={label} hint={hint} error={error} id={id}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(FIELD, "h-11", className)}
        {...props}
      />
    </FieldWrapper>
  );
}

export function Textarea({
  label,
  hint,
  error,
  id: idProp,
  className,
  ...props
}: CommonProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldWrapper label={label} hint={hint} error={error} id={id}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(FIELD, "min-h-24 py-2", className)}
        {...props}
      />
    </FieldWrapper>
  );
}

export function Select({
  label,
  hint,
  error,
  id: idProp,
  className,
  children,
  ...props
}: CommonProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const generated = useId();
  const id = idProp ?? generated;
  return (
    <FieldWrapper label={label} hint={hint} error={error} id={id}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(FIELD, "h-11 pr-8", className)}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

/** A checkbox with its label to the right. */
export function Checkbox({
  label,
  className,
  ...props
}: { label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2.5", className)}>
      <input type="checkbox" className="size-4.5 rounded border-border-strong accent-accent" {...props} />
      {label}
    </label>
  );
}
