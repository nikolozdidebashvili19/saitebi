import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { messagesFor } from "@/i18n/dictionaries";
import { FEATURES } from "@/lib/domain";
import { assembleSite, copySectionsOf, planContent, type SiteCopy, type SiteSource } from "@/lib/site/assemble";
import { builtInTemplates } from "@/lib/site/templates";
import { EMPTY_DETAILS } from "@/lib/validation/details";
import { salonMedia, salonSource } from "@/test/site-fixtures";
import type { RenderContext } from "./render-context";

// next/font only works inside the Next.js compiler; the class names do not matter here.
vi.mock("./fonts", () => ({
  SITE_FONT_VARIABLES: "",
  HEADING_FONT_STACK: new Proxy({}, { get: () => "serif" }),
  BODY_FONT_STACK: new Proxy({}, { get: () => "sans-serif" }),
}));
const { Site } = await import("./site");

/** A business that uses every feature, so every section type is rendered. */
function everything(): SiteSource {
  return salonSource({
    secondaryLanguage: "en",
    selectedFeatures: [...FEATURES],
    businessInfo: { ...salonSource().businessInfo, email: "a@b.ge" },
    details: {
      ...EMPTY_DETAILS,
      services: [{ id: "s1", name: "<script>alert(1)</script>", price: 30, priceFrom: false }],
      products: [{ id: "p1", name: "შამპუნი", price: 25 }],
      menu: [{ id: "d1", category: "სალათები", name: "ქართული სალათი", price: 12 }],
      team: [{ id: "m1", name: "ნინო" }],
      memberships: [{ id: "ms1", name: "თვიური", price: 90, period: "month", features: ["ჯგუფური ვარჯიში"] }],
      schedule: [{ id: "c1", day: 2, start: "18:00", end: "19:00", name: "იოგა" }],
      offers: [{ id: "o1", title: "-20%", validUntil: "2027-03-01" }],
      reviews: [{ id: "r1", author: "ანა", text: "საუკეთესო სალონი", rating: 5 }],
      faq: [{ id: "q1", question: "ღიაა კვირას?", answer: "არა." }],
      booking: { instructions: "ჩაეწერეთ წინასწარ." },
    },
  });
}

function copyFor(types: string[]): SiteCopy {
  const t = (s: string) => ({ ka: s, en: `${s} (en)` });
  return {
    seo: { title: t("სათაური"), description: t("აღწერა") },
    hero: { eyebrow: t("ვაკე"), heading: t("მთავარი სათაური"), subheading: t("ქვესათაური"), primaryCta: t("ჩაწერა"), secondaryCta: t("მეტი") },
    sections: Object.fromEntries(types.map((s) => [s, { navLabel: t(s), heading: t(`${s} სათაური`), intro: t("შესავალი"), body: t("ტექსტი") }])),
    footerTagline: t("ფუტერი"),
  };
}

function render(templateKey: string, locale: "ka" | "en" = "ka") {
  const template = builtInTemplates().find((t) => t.key === templateKey)!;
  const source = everything();
  const media = salonMedia();
  const plan = planContent(template.blueprint, source, media);
  const content = assembleSite(plan, source, media, copyFor(copySectionsOf(plan)));
  const ctx: RenderContext = {
    websiteId: "65a1b2c3d4e5f60718293a40",
    businessName: source.businessName,
    businessType: source.businessType,
    content,
    info: source.businessInfo,
    media: Object.fromEntries(media.map((m) => [m.id, { sources: [{ width: 640, url: `/img/${m.id}.webp` }], width: 640, height: 480, alt: null }])),
    locale,
    primary: "ka",
    mode: "preview",
    t: messagesFor(locale),
  };
  return { html: renderToStaticMarkup(<Site ctx={ctx} />), content };
}

describe("Site renderer", () => {
  it.each(builtInTemplates().map((t) => t.key))("renders every section of %s", (key) => {
    const { html, content } = render(key);
    expect(content.sections).toHaveLength(17);
    for (const section of content.sections) expect(html, `${key}: ${section.type}`).toContain(`id="${section.id}"`);
  });

  it("escapes text instead of running it", () => {
    const { html } = render("beauty_salon.elegant");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("renders the chosen language and keeps owner text in its own language", () => {
    const { html } = render("beauty_salon.modern", "en");
    expect(html).toContain('lang="en"');
    expect(html).toContain("მთავარი სათაური (en)");
    // Owner-entered items exist only in Georgian and fall back to it.
    expect(html).toContain("ქართული სალათი");
  });

  it("disables forms outside the published site", () => {
    const { html } = render("restaurant.warm");
    expect(html).toContain("<fieldset disabled");
    expect(html).toContain(messagesFor("ka").site.form.previewDisabled);
  });

  it("links phone and WhatsApp buttons to the owner's number only", () => {
    const { html } = render("gym.bold");
    expect(html).toContain('href="tel:+995555123456"');
    expect(html).toContain('href="https://wa.me/995555123456"');
  });
});
