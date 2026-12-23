import type { StaticImageData } from "next/image";
import khachapuri from "@/assets/landing/khachapuri.jpg";
import khinkaliTall from "@/assets/landing/khinkali-tall.jpg";
import khinkaliWide from "@/assets/landing/khinkali-wide.jpg";
import mountainsWide from "@/assets/landing/mountains-wide.jpg";
import nailPolishTall from "@/assets/landing/nail-polish-tall.jpg";
import { BUSINESS_PHOTO } from "@/components/dashboard/business-photo";
import type { Messages } from "@/i18n/types";
import type { BusinessType } from "@/lib/domain";
import type { TemplateSummary } from "@/server/templates";
import type { SampleItems } from "./sample-items";

const EXAMPLES: Record<BusinessType, { section: SampleItems["section"]; prices: [number, number, number] }> = {
  beauty_salon: { section: "services", prices: [40, 120, 35] },
  barbershop: { section: "services", prices: [40, 25, 55] },
  gym: { section: "memberships", prices: [120, 300, 15] },
  restaurant: { section: "menu", prices: [18, 24, 9] },
  cafe: { section: "menu", prices: [7, 9, 14] },
  hotel: { section: "services", prices: [180, 260, 320] },
  dental_clinic: { section: "services", prices: [50, 90, 350] },
  car_service: { section: "services", prices: [40, 60, 80] },
  photography: { section: "services", prices: [200, 350, 900] },
  other: { section: "services", prices: [50, 120, 240] },
};

type Hero = TemplateSummary["variants"]["hero"];

/** Other photos of the same business, where one suits a layout better. */
const PHOTOS: Partial<Record<BusinessType, Partial<Record<Hero, StaticImageData>>>> = {
  restaurant: { framed: khinkaliWide, minimal: khachapuri, split: khinkaliTall, full_image: khinkaliTall, arch: khachapuri, printed: khinkaliWide },
  beauty_salon: { arch: nailPolishTall, split: nailPolishTall, full_image: nailPolishTall },
  hotel: { framed: mountainsWide, full_image: mountainsWide, minimal: mountainsWide },
};

/** A photo and prices typical of the business, shown in design previews until the owner adds their own. They never reach a website. */
export function templateExample(type: BusinessType, hero: Hero, t: Messages): { photo: string | null; sample: SampleItems } {
  const { section, prices } = EXAMPLES[type];
  const items = t.wizard.template.exampleItems[type].map((name, i) => ({ id: String(i), name, price: prices[i] }));
  return { photo: (PHOTOS[type]?.[hero] ?? BUSINESS_PHOTO[type])?.src ?? null, sample: { section, items } };
}
