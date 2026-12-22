"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Modal on the native `<dialog>`: focus trap, Escape and top layer come from the browser. */
export function Dialog({
  open,
  onClose,
  labelledBy,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  /** Id of the element that names the dialog. */
  labelledBy: string;
  /** Size and position; centered by default. */
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
      // The panel fills the dialog, so a click on the dialog itself is a click on the backdrop.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        "border border-border bg-surface p-0 text-foreground shadow-floating backdrop:bg-foreground/30",
        "opacity-0 transition-opacity duration-150 open:opacity-100 starting:open:opacity-0",
        className ?? "m-auto w-[calc(100%-2rem)] max-w-md rounded-xl",
      )}
    >
      {children}
    </dialog>
  );
}

/** A yes/no question before something with consequences. */
export function ConfirmDialog({
  open,
  onClose,
  id,
  title,
  text,
  error,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  id: string;
  title: string;
  text: string;
  error?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy={id}>
      <div className="p-6">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        <p className="mt-2 text-sm text-muted">{text}</p>
        {error && <div className="mt-4">{error}</div>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">{actions}</div>
      </div>
    </Dialog>
  );
}
