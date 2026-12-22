import { Icon } from "@/components/ui/icon";
import type { Locale, Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format-price";
import type { TemplateSummary } from "@/server/templates";
import { themeStyle } from "@/site/theme";
import type { SampleItems } from "../sample-items";

const HEADING = { fontFamily: "var(--site-heading-font)", fontStretch: "var(--site-heading-stretch)" };

/** The owner's future website in the design's real colors, fonts and corners, with their own name, photo and prices. */
export function TemplateSample({
  template,
  name,
  coverUrl,
  sample,
  locale,
  t,
}: {
  template: TemplateSummary;
  name: string;
  coverUrl: string | null;
  sample: SampleItems | null;
  locale: Locale;
  t: Messages;
}) {
  const names = t.generation.sectionNames;
  const rows = sample
    ? sample.items.map((item) => ({ name: item.name, price: item.price === undefined ? "" : formatPrice(Math.round(item.price * 100), "GEL", locale) }))
    : [names.about, names.gallery, names.contact].map((section) => ({ name: section, price: "" }));

  const nav = (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="truncate font-semibold">{name}</span>
      <span className="flex shrink-0 gap-3" style={{ color: "var(--site-muted)" }}>
        <span>{sample ? names[sample.section] : names.about}</span>
        <span>{names.contact}</span>
      </span>
    </div>
  );
  const photo = (className: string) => (
    <div className={cn("flex items-center justify-center overflow-hidden", className)} style={{ background: "var(--site-surface)", color: "var(--site-muted)" }}>
      {coverUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- already-optimized storage image
        <img src={coverUrl} alt="" className="size-full object-cover" />
      ) : (
        <Icon name="image" className="size-7" />
      )}
    </div>
  );
  const button = (
    <span className="px-4 py-2 text-xs font-semibold" style={{ background: "var(--site-primary)", color: "var(--site-primary-text)", borderRadius: "var(--site-radius)" }}>
      {names.contact}
    </span>
  );
  const priceList = (
    <ul className="text-sm">
      {rows.map((row, i) => (
        <li key={i} className="flex justify-between gap-3 border-b py-2 last:border-b-0" style={{ borderColor: "var(--site-border)" }}>
          <span className="truncate">{row.name}</span>
          <span className="shrink-0 font-semibold">{row.price}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div
      aria-hidden
      style={{ ...themeStyle(template.theme), background: "var(--site-bg)", color: "var(--site-text)", fontFamily: "var(--site-body-font)" }}
      className="flex aspect-[3/4] flex-col overflow-hidden"
    >
      {template.style === "warm" || template.style === "modern" ? (
        <div className="flex min-h-0 flex-1 flex-col gap-4 p-5">
          {nav}
          <div
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
            style={{ background: "var(--site-primary)", color: "var(--site-primary-text)", borderRadius: "var(--site-radius)" }}
          >
            <p className="line-clamp-2 p-5 text-3xl leading-tight font-semibold break-words" style={HEADING}>
              {name}
            </p>
            {photo("min-h-0 flex-1")}
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {rows.map((row, i) => (
              <div key={i} className="min-w-0 p-3 text-xs" style={{ background: "var(--site-surface)", borderRadius: "var(--site-radius)" }}>
                <p className="line-clamp-2 min-h-8 leading-tight break-words">{row.name}</p>
                <p className="mt-1 min-h-4 font-semibold">{row.price}</p>
              </div>
            ))}
          </div>
        </div>
      ) : template.style === "luxury" || template.style === "bold" ? (
        <>
          {photo("min-h-0 flex-1")}
          <div className="flex flex-col items-center gap-3 px-5 py-7 text-center">
            <p className="line-clamp-2 text-3xl leading-tight font-semibold break-words" style={HEADING}>
              {name}
            </p>
            <p className="text-sm" style={{ color: "var(--site-muted)" }}>
              {rows.map((row) => row.name).join(" · ")}
            </p>
            {template.style === "bold" ? (
              button
            ) : (
              <span className="border px-4 py-2 text-xs font-semibold" style={{ borderColor: "var(--site-primary)", color: "var(--site-primary)", borderRadius: "var(--site-radius)" }}>
                {names.contact}
              </span>
            )}
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4 p-5">
          {nav}
          {photo("min-h-0 flex-1")}
          <p className="line-clamp-2 text-3xl leading-tight font-semibold break-words" style={HEADING}>
            {name}
          </p>
          {priceList}
        </div>
      )}
    </div>
  );
}
