import type { SiteCopy, SiteSource, SourceMedia } from "@/lib/site/assemble";
import { builtInTemplates } from "@/lib/site/templates";
import { EMPTY_DETAILS } from "@/lib/validation/details";

export const salonBlueprint = () => builtInTemplates().find((t) => t.key === "beauty_salon.elegant")!.blueprint;

export function salonSource(overrides: Partial<SiteSource> = {}): SiteSource {
  return {
    businessName: "სალონი ნინო",
    businessType: "beauty_salon",
    language: "ka",
    secondaryLanguage: null,
    businessInfo: {
      shortDescription: "სილამაზის სალონი ვაკეში.",
      address: "ჭავჭავაძის გამზირი 10, თბილისი",
      phone: "+995 555 12 34 56",
      socialLinks: [{ platform: "instagram", url: "https://instagram.com/salon" }],
      workingHours: [{ day: 0, closed: false, open: "10:00", close: "20:00" }],
    },
    selectedFeatures: ["about", "services", "pricing", "team", "gallery", "appointment_requests", "contact", "map", "social_links", "call_button"],
    details: {
      ...EMPTY_DETAILS,
      services: [
        { id: "s1", name: "თმის შეჭრა", price: 30, priceFrom: true, durationMinutes: 45 },
        { id: "s2", name: "მანიკური", priceFrom: false },
      ],
      team: [{ id: "m1", name: "ნინო", role: "სტილისტი", photoMediaId: "65a1b2c3d4e5f60718293a4c" }],
      booking: { instructions: "ჩაეწერეთ ერთი დღით ადრე." },
    },
    designPreferences: {},
    ...overrides,
  };
}

export const salonMedia = (): SourceMedia[] => [
  { id: "65a1b2c3d4e5f60718293a4a", role: "logo", order: 0 },
  { id: "65a1b2c3d4e5f60718293a4b", role: "interior", order: 0 },
  { id: "65a1b2c3d4e5f60718293a4c", role: "team", order: 0 },
  { id: "65a1b2c3d4e5f60718293a4d", role: "gallery", order: 0 },
];

/** Plausible AI copy covering every section a salon plan can contain. */
export function salonCopy(languages: ("ka" | "en")[] = ["ka"]): SiteCopy {
  const t = (text: string) => Object.fromEntries(languages.map((l) => [l, `${text}${l === "en" ? " (en)" : ""}`]));
  const section = (name: string) => ({ navLabel: t(name), heading: t(`${name} სათაური`), intro: t(`${name} შესავალი`) });
  return {
    seo: { title: t("სალონი ნინო — სილამაზის სალონი"), description: t("სილამაზის სალონი ვაკეში") },
    hero: { eyebrow: t("ვაკე"), heading: t("სილამაზე ვაკის გულში"), subheading: t("მოგვინახულეთ"), primaryCta: t("ჩაწერა"), secondaryCta: t("სერვისები") },
    sections: {
      about: { ...section("ჩვენ შესახებ"), body: t("ჩვენი სალონი ვაკეშია.") },
      services: section("სერვისები"),
      team: section("გუნდი"),
      gallery: section("გალერეა"),
      booking: section("ჩაწერა"),
      contact: section("კონტაქტი"),
      map: section("რუკა"),
    },
    footerTagline: t("სილამაზე ყოველდღე"),
  };
}
