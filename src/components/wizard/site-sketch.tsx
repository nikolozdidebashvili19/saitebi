import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import type { Locale, Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format-price";
import type { SectionType, Theme } from "@/lib/site/content-schema";
import { SITE_FONT_VARIABLES } from "@/site/fonts";
import { themeStyle } from "@/site/theme";
import { sampleItems, type PricedItems } from "./sample-items";

export interface Sketch {
  name: string;
  theme: Omit<Theme, "floatingActions">;
  description: string;
  phone: string;
  address: string;
  coverUrl: string | null;
  logoUrl: string | null;
  /** Photos of the place and the work, for the gallery. */
  photoUrls: string[];
  /** Sections between the banner and the footer. */
  sections: SectionType[];
  /** The owner's dishes, services and other lists with prices. */
  items: PricedItems;
  locale: Locale;
}

/** A step's form with the owner's website beside it, filling in as they go. Phones show the form alone. */
export function WithSketch({ sketch, t, children }: { sketch: Sketch; t: Messages; children: ReactNode }) {
  return (
    <div className="grid gap-x-14 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-8">{children}</div>
      <aside className="max-lg:hidden">
        <div className="sticky top-6 rounded-2xl bg-subtle p-4">
          <SiteSketch sketch={sketch} t={t} />
          <p className="mt-4 px-1 text-sm text-muted">{t.wizard.sketchNote}</p>
        </div>
      </aside>
    </div>
  );
}

/** The website in outline: only what the owner entered, and grey bars where something can still be added. */
function SiteSketch({ sketch, t }: { sketch: Sketch; t: Messages }) {
  const names = t.generation.sectionNames;
  const sample = sampleItems(sketch.items, 3, sketch.sections);
  const photos = sketch.photoUrls.slice(0, 3);
  const contact = [sketch.phone, sketch.address].filter(Boolean);
  const wide = sketch.sections.filter((s) => s === sample?.section || (s === "gallery" && photos.length > 0) || (s === "contact" && contact.length > 0));
  const small = sketch.sections.filter((s) => !wide.includes(s));

  return (
    <div
      aria-hidden
      style={{ ...themeStyle(sketch.theme), background: "var(--site-bg)", color: "var(--site-text)", fontFamily: "var(--site-body-font)" }}
      className={cn(SITE_FONT_VARIABLES, "max-h-[calc(100vh-24rem)] min-h-90 overflow-hidden rounded-xl text-sm shadow-floating")}
    >
      <div className="flex items-center gap-2 px-4 py-3">
        {sketch.logoUrl && <Photo url={sketch.logoUrl} className="size-6 rounded-sm" />}
        <span className="truncate text-xs font-semibold">{sketch.name}</span>
      </div>

      <div style={{ background: "var(--site-primary)", color: "var(--site-primary-text)" }}>
        <div className="px-4 py-5">
          <p className="line-clamp-2 text-2xl leading-tight font-semibold break-words" style={{ fontFamily: "var(--site-heading-font)", fontStretch: "var(--site-heading-stretch)" }}>
            {sketch.name}
          </p>
          {sketch.description ? <p className="mt-2 line-clamp-2 text-xs leading-relaxed break-words">{sketch.description}</p> : <Bars className="mt-3" />}
        </div>
        {sketch.coverUrl ? (
          <Photo url={sketch.coverUrl} className="h-32 w-full" />
        ) : (
          <div className="flex h-20 items-center justify-center" style={{ background: "var(--site-surface)", color: "var(--site-muted)" }}>
            <Icon name="image" className="size-6" />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2.5 p-4">
        {wide.map((section) => (
          <Block key={section} title={names[section]}>
            {section === sample?.section ? (
              <ul className="mt-1.5 text-xs">
                {sample.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 border-t py-1.5 first:border-t-0" style={{ borderColor: "var(--site-border)" }}>
                    <span className="truncate">{item.name}</span>
                    <span className="shrink-0 font-semibold tabular-nums">
                      {item.price !== undefined && formatPrice(Math.round(item.price * 100), "GEL", sketch.locale)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : section === "gallery" ? (
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {photos.map((url) => (
                  <Photo key={url} url={url} className="aspect-square w-full" />
                ))}
              </div>
            ) : (
              contact.map((line) => (
                <p key={line} className="mt-1 truncate text-xs" style={{ color: "var(--site-muted)" }}>
                  {line}
                </p>
              ))
            )}
          </Block>
        ))}
        {small.length > 0 && (
          <div className="grid grid-cols-2 gap-2.5">
            {small.map((section) => (
              <Block key={section} title={names[section]}>
                <Bars className="mt-2.5" />
              </Block>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0 p-3" style={{ background: "var(--site-surface)", borderRadius: "var(--site-radius)" }}>
      <p className="truncate text-xs font-semibold">{title}</p>
      {children}
    </div>
  );
}

/** Stands for text that is not there yet. */
function Bars({ className }: { className: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5 opacity-20", className)}>
      <span className="h-1.5 w-full rounded-full bg-current" />
      <span className="h-1.5 w-3/5 rounded-full bg-current" />
    </div>
  );
}

function Photo({ url, className }: { url: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- already-optimized storage image
  return <img src={url} alt="" className={cn("object-cover", className)} />;
}
