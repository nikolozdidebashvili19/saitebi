import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface Column<T> {
  label: string;
  cell: (row: T) => ReactNode;
  /** Right-aligned digits of equal width. */
  numeric?: boolean;
}

/** A table on wide screens; on phones each row becomes a block with its labels. */
export function DataTable<T>({ label, columns, rows, rowKey, empty }: {
  label: string;
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  empty: string;
}) {
  if (!rows.length) return <p className="rounded-xl border border-border bg-subtle px-6 py-10 text-center text-muted">{empty}</p>;
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <table aria-label={label} className="w-full text-left max-md:block">
        <thead className="bg-subtle text-sm text-muted max-md:sr-only">
          <tr>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={cn("px-4 py-2.5 font-medium", c.numeric && "text-right")}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border max-md:block">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="max-md:flex max-md:flex-col max-md:gap-2 max-md:p-4">
              {columns.map((c, i) => (
                <td
                  key={c.label}
                  className={cn("align-middle max-md:flex max-md:flex-wrap max-md:justify-between max-md:gap-x-4 max-md:gap-y-1 md:px-4 md:py-3", c.numeric && "tabular-nums md:text-right")}
                >
                  {/* The first cell names the row and needs no label. */}
                  {i > 0 && <span className="shrink-0 text-sm text-muted md:hidden">{c.label}</span>}
                  <div className={cn("min-w-0 break-words", i > 0 && "max-md:ml-auto max-md:text-right")}>{c.cell(row)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
