import { describe, expect, it } from "vitest";
import { messagesFor } from "@/i18n/dictionaries";
import { assembleSite, planContent } from "@/lib/site/assemble";
import { salonBlueprint, salonCopy, salonMedia, salonSource } from "@/test/site-fixtures";
import { actionHref, formatPrice, phoneDigits, text, type RenderContext } from "./render-context";
import { jsonLdScript, localBusinessJsonLd, siteMetadata } from "./seo";

function ctx(overrides: Partial<RenderContext> = {}): RenderContext {
  const source = salonSource();
  const plan = planContent(salonBlueprint(), source, salonMedia());
  return {
    websiteId: "w1",
    businessName: source.businessName,
    businessType: source.businessType,
    content: assembleSite(plan, source, salonMedia(), salonCopy()),
    info: source.businessInfo,
    media: {},
    locale: "ka",
    primary: "ka",
    mode: "preview",
    t: messagesFor("ka"),
    ...overrides,
  };
}

describe("render helpers", () => {
  it("shows the requested language, falling back to the main one", () => {
    expect(text(ctx({ locale: "en" }), { ka: "გამარჯობა", en: "Hello" })).toBe("Hello");
    expect(text(ctx({ locale: "en" }), { ka: "გამარჯობა" })).toBe("გამარჯობა");
    expect(text(ctx(), undefined)).toBe("");
  });

  it("normalizes Georgian phone numbers for tel: and WhatsApp links", () => {
    expect(phoneDigits("+995 555 12 34 56")).toBe("995555123456");
    expect(phoneDigits("555 12 34 56")).toBe("995555123456");
    expect(phoneDigits("(032) 2 12 34 56")).toBe("0322123456");
  });

  it("links buttons only to real targets", () => {
    const c = ctx();
    expect(actionHref(c, { kind: "section", label: { ka: "x" }, target: "booking" })).toBe("#booking");
    expect(actionHref(c, { kind: "whatsapp", label: { ka: "x" } })).toBe("https://wa.me/995555123456");
    // No email in the business info: no mailto link at all.
    expect(actionHref(c, { kind: "email", label: { ka: "x" } })).toBeNull();
  });

  it("formats prices in GEL for each language", () => {
    expect(formatPrice(ctx(), { amount: 45, from: true })).toBe("45\u00a0₾-დან");
    expect(formatPrice(ctx({ locale: "en", t: messagesFor("en") }), { amount: 45, from: true })).toBe("from 45\u00a0₾");
    expect(formatPrice(ctx(), { amount: 1.5 })).toBe("1.50\u00a0₾");
    expect(formatPrice(ctx(), undefined)).toBe("");
  });
});

describe("SEO", () => {
  it("builds business data only from facts the owner entered", () => {
    const data = localBusinessJsonLd(ctx(), "https://salon.saiti.ge");
    expect(data).toMatchObject({
      "@type": "BeautySalon",
      name: "სალონი ნინო",
      telephone: "+995555123456",
      url: "https://salon.saiti.ge",
      sameAs: ["https://instagram.com/salon"],
    });
    expect(data).not.toHaveProperty("email");
    expect(data.openingHoursSpecification).toEqual([
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Monday", opens: "10:00", closes: "20:00" },
    ]);
  });

  it("cannot close its <script> tag from content", () => {
    const out = jsonLdScript({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(JSON.parse(out).name).toBe("</script><script>alert(1)</script>");
  });

  it("marks previews as not indexable", () => {
    expect(siteMetadata(ctx(), { noIndex: true }).robots).toEqual({ index: false, follow: false });
    expect(siteMetadata(ctx()).title).toBe("სალონი ნინო — სილამაზის სალონი");
  });
});
