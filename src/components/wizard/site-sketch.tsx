import type { ReactNode } from "react";
import type { Locale, Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { BusinessType } from "@/lib/domain";
import type { SectionType, Theme } from "@/lib/site/content-schema";
import type { TemplateSummary } from "@/server/templates";
import { SITE_FONT_VARIABLES } from "@/site/fonts";
import { themeStyle } from "@/site/theme";
import { sampleItems, type PricedItems } from "./sample-items";
import { TemplateSample } from "./steps/template-sample";
import { templateExample } from "./template-example";

export interface Sketch {
  name: string;
  businessType: BusinessType;
  theme: Omit<Theme, "floatingActions">;
  variants: TemplateSummary["variants"];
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
  const example = templateExample(sketch.businessType, sketch.variants.hero, t);
  const ownItems = sampleItems(sketch.items, 3, sketch.sections);
  const sample = ownItems ?? (sketch.sections.includes(example.sample.section) ? example.sample : null);
  const coverUrl = sketch.coverUrl ?? example.photo;
  const showsExample = sample !== ownItems || coverUrl !== sketch.coverUrl;
  return (
    <div className="grid gap-x-14 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-8">{children}</div>
      <aside className="max-lg:hidden">
        <div className="sticky top-6 rounded-2xl bg-subtle p-4">
          <div className={cn(SITE_FONT_VARIABLES, "max-h-[calc(100vh-15rem)] min-h-90 overflow-hidden rounded-xl shadow-floating")}>
            <TemplateSample
              template={sketch}
              name={sketch.name}
              logoUrl={sketch.logoUrl}
              coverUrl={coverUrl}
              description={sketch.description}
              facts={[sketch.address, sketch.phone].filter(Boolean)}
              sample={sample}
              locale={sketch.locale}
              t={t}
            />
            <MoreSections sketch={sketch} shown={sample?.section} t={t} />
          </div>
          <p className="mt-4 px-1 text-sm text-muted">{showsExample ? t.wizard.sketchExampleNote : t.wizard.sketchNote}</p>
        </div>
      </aside>
    </div>
  );
}

/** What follows on the website: the owner's photos and the names of the other sections. */
function MoreSections({ sketch, shown, t }: { sketch: Sketch; shown?: SectionType; t: Messages }) {
  const photos = sketch.sections.includes("gallery") ? sketch.photoUrls.slice(0, 3) : [];
  const others = sketch.sections.filter((section) => section !== shown);
  return (
    <div aria-hidden style={{ ...themeStyle(sketch.theme), background: "var(--site-bg)", fontFamily: "var(--site-body-font)" }}>
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-1.5 px-5 pb-4">
          {photos.map((url) => (
            // eslint-disable-next-line @next/next/no-img-element -- already-optimized storage image
            <img key={url} src={url} alt="" className="aspect-square w-full object-cover" style={{ borderRadius: "calc(var(--site-radius) * 0.6)" }} />
          ))}
        </div>
      )}
      {others.length > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 px-5 py-3.5 text-xs" style={{ background: "var(--site-primary)", color: "var(--site-primary-text)" }}>
          {others.map((section) => (
            <span key={section}>{t.generation.sectionNames[section]}</span>
          ))}
        </p>
      )}
    </div>
  );
}
