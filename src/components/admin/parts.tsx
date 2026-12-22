import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

/** The key figures of a page. In two columns, the first of an odd number takes a whole row. */
export function Stats({ items }: { items: { label: string; value: string; hint?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none">
      {items.map((item) => (
        <div key={item.label} className="bg-surface p-5 max-xl:first:nth-last-[odd]:col-span-2">
          <dt className="text-muted">{item.label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{item.value}</dd>
          {item.hint && <dd className="mt-1 text-sm text-muted">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** Everything known about one user or website. Rows without a value are left out. */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <Card className="p-6 md:p-8">
      <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
        {items
          .filter((item) => item.value !== null)
          .map((item) => (
            <div key={item.label} className="min-w-0">
              <dt className="text-sm text-muted">{item.label}</dt>
              <dd className="mt-0.5 break-words">{item.value}</dd>
            </div>
          ))}
      </dl>
    </Card>
  );
}

export function PageTitle({ children, text }: { children: ReactNode; text?: string }) {
  return (
    <div>
      <h1 className="text-[28px] leading-tight font-semibold tracking-tight break-words sm:text-[32px]">{children}</h1>
      {text && <p className="mt-2 text-muted">{text}</p>}
    </div>
  );
}

export function Section({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title}</h2>
      {text && <p className="mt-1 text-muted">{text}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function TextLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={cn("rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-accent", className)}>
      {children}
    </Link>
  );
}

/** An account by its email address, or a note that it was deleted. */
export function OwnerLink({ owner, deleted }: { owner: { id: string; email: string } | null; deleted: string }) {
  if (!owner) return <span className="text-muted">{deleted}</span>;
  return <TextLink href={`/admin/users/${owner.id}`} className="break-all">{owner.email}</TextLink>;
}
