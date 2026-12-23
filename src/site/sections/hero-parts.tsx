import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { groupOpenDays, isAllDay } from "@/lib/working-hours";
import { formatPrice, phoneDigits, text, type RenderContext } from "../render-context";

/** What every layout of the opening screen has to place. */
export interface HeroParts {
  frame: { id: string; "data-node-id": string };
  ctx: RenderContext;
  heading: (size: "s-display" | "s-display-half", className?: string) => ReactNode;
  lead: ReactNode;
  actions: ReactNode;
  hasImage: boolean;
  photo: (sizes: string, className: string) => ReactNode;
}

export const COVER = "s-reveal size-full object-cover";

/** Where the business is, when it is open and its number: what most visitors came for. */
export function Facts({ ctx, className }: { ctx: RenderContext; className?: string }) {
  const { address, phone, workingHours } = ctx.info;
  const days = ctx.t.calendar.weekdays;
  const hours = groupOpenDays(workingHours ?? []);
  if (!address && !phone && hours.length === 0) return null;
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {address && <p>{address}</p>}
      {hours.length > 0 && (
        <ul>
          {hours.map((h) => (
            <li key={h.from}>
              {days[h.from]}
              {h.to > h.from && `–${days[h.to]}`}{" "}
              <span className="font-semibold whitespace-nowrap tabular-nums">{isAllDay(h) ? ctx.t.site.allDay : `${h.open}–${h.close}`}</span>
            </li>
          ))}
        </ul>
      )}
      {phone && (
        <p>
          <a href={`tel:+${phoneDigits(phone)}`} className="s-underline font-semibold whitespace-nowrap tabular-nums">
            {phone}
          </a>
        </p>
      )}
    </div>
  );
}

export interface Priced {
  id: string;
  name: string;
  price: string;
  section: string;
}

/** The first priced things the business offers, for the opening screen. */
export function firstPrices(ctx: RenderContext, max: number): Priced[] {
  return ctx.content.sections
    .flatMap((s) => {
      const items =
        s.type === "services" || s.type === "products"
          ? s.props.items
          : s.type === "menu"
            ? s.props.categories.flatMap((c) => c.items)
            : s.type === "memberships"
              ? s.props.plans
              : [];
      return items.map((item) => ({ id: item.id, name: text(ctx, item.name), price: formatPrice(ctx, item.price), section: s.id }));
    })
    .filter((item) => item.price)
    .slice(0, max);
}
