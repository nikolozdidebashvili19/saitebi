import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { FIELD } from "@/components/ui/input";
import { SEGMENT, SEGMENTED, SEGMENT_OFF, SEGMENT_ON } from "@/components/ui/segmented";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";

interface ListState {
  path: string;
  q?: string;
  /** Absent when the list is not filtered; "all" is left out of the address. */
  filter?: string;
}

function href({ path, q, filter }: ListState, page = 1): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (filter && filter !== "all") params.set("filter", filter);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** Search and filter kept in the address, so a view can be reloaded and shared. */
export function ListControls({ filters, searchHint, t, ...list }: ListState & {
  filters: Record<string, string>;
  /** What can be searched for; no search box without it. */
  searchHint?: string;
  t: Messages;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <nav aria-label={t.admin.filterLabel} className="max-w-full overflow-x-auto">
        <div className={SEGMENTED}>
          {Object.entries(filters).map(([value, label]) => (
            <Link
              key={value}
              href={href({ ...list, filter: value })}
              aria-current={value === list.filter ? "page" : undefined}
              className={cn(SEGMENT, "whitespace-nowrap", value === list.filter ? SEGMENT_ON : SEGMENT_OFF)}
            >
              {label}
            </Link>
          ))}
        </div>
      </nav>
      {searchHint && (
        <form action={list.path} role="search" className="flex min-w-0 flex-1 basis-96 gap-2">
          {list.filter && list.filter !== "all" && <input type="hidden" name="filter" value={list.filter} />}
          {/* The key resets the box when the search is cleared by a link. */}
          <input key={list.q} type="search" name="q" defaultValue={list.q} maxLength={100} placeholder={searchHint} aria-label={searchHint} className={cn(FIELD, "h-11 min-w-0")} />
          <button type="submit" className={buttonClasses("secondary", "md")}>
            {t.admin.search}
          </button>
          {list.q && (
            <Link href={href({ ...list, q: "" })} className={buttonClasses("ghost", "md")}>
              {t.admin.clear}
            </Link>
          )}
        </form>
      )}
    </div>
  );
}

export function Pagination({ page, pages, total, t, ...list }: ListState & { page: number; pages: number; total: number; t: Messages }) {
  const ta = t.admin;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-muted">
      <p>
        {format(ta.total, { n: String(total) })}
        {pages > 1 && ` · ${format(ta.page, { page: String(page), pages: String(pages) })}`}
      </p>
      {pages > 1 && (
        <nav className="flex gap-2">
          {page > 1 && (
            <Link href={href(list, page - 1)} className={buttonClasses("secondary", "sm")}>
              {ta.previous}
            </Link>
          )}
          {page < pages && (
            <Link href={href(list, page + 1)} className={buttonClasses("secondary", "sm")}>
              {ta.next}
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
