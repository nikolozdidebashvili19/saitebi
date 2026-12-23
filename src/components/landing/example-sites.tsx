import type { StaticImageData } from "next/image";
import barber from "@/assets/landing/barber.jpg";
import clinic from "@/assets/landing/dental-clinic.jpg";
import khachapuri from "@/assets/landing/khachapuri.jpg";
import khinkali from "@/assets/landing/khinkali-wide.jpg";
import mountains from "@/assets/landing/mountains.jpg";
import nailPolish from "@/assets/landing/nail-polish.jpg";
import type { SampleItems } from "@/components/wizard/sample-items";
import { TemplateSample } from "@/components/wizard/steps/template-sample";
import { format } from "@/i18n/format";
import type { Locale, Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { builtInTemplates } from "@/lib/site/templates";
import { SITE_FONT_VARIABLES } from "@/site/fonts";

type SiteKey = keyof Messages["home"]["examples"]["sites"];

interface Example {
  key: SiteKey;
  /** One of the designs customers choose from. */
  design: string;
  photo: StaticImageData;
  section: SampleItems["section"];
  prices: [number, number, number];
}

const EXAMPLES: Example[] = [
  { key: "restaurant", design: "restaurant.poster", photo: khinkali, section: "menu", prices: [1.9, 16, 12] },
  { key: "hotel", design: "hotel.evening", photo: mountains, section: "services", prices: [180, 240, 60] },
  { key: "salon", design: "beauty_salon.retro", photo: nailPolish, section: "services", prices: [45, 60, 70] },
  { key: "barbershop", design: "barbershop.bold", photo: barber, section: "services", prices: [40, 25, 55] },
  { key: "dental", design: "dental_clinic.clean", photo: clinic, section: "services", prices: [50, 120, 350] },
  { key: "bakery", design: "cafe.warm", photo: khachapuri, section: "menu", prices: [16, 14, 5] },
];

/** Made-up businesses in the designs customers really get. */
export function ExampleSites({ locale, t }: { locale: Locale; t: Messages }) {
  const { siteLabel, sites } = t.home.examples;
  const designs = new Map(builtInTemplates().map((design) => [design.key, design.blueprint]));
  return (
    <ul className={cn("grid gap-6 sm:grid-cols-2 lg:grid-cols-3", SITE_FONT_VARIABLES)}>
      {EXAMPLES.map(({ key, design, photo, section, prices }) => {
        const { theme, variants } = designs.get(design)!;
        const { name, items } = sites[key];
        return (
          <li key={key} className="max-sm:nth-[n+4]:hidden">
            <div role="img" aria-label={format(siteLabel, { name })} className="overflow-hidden rounded-xl ring-1 ring-border">
              <TemplateSample
                template={{ theme, variants }}
                name={name}
                coverUrl={photo.src}
                sample={{ section, items: items.map((item, i) => ({ id: item, name: item, price: prices[i] })) }}
                locale={locale}
                t={t}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
