import { describe, expect, it } from "vitest";
import { collectMediaIds, websiteContentSchema, type WebsiteContent } from "./content-schema";

const MEDIA = "65a1b2c3d4e5f60718293a4b";

/** A small but complete site, used as the baseline that each test breaks in one way. */
function validContent(): WebsiteContent {
  return {
    schemaVersion: 1,
    theme: {
      mode: "light",
      colors: { background: "#FFFFFF", surface: "#F6F8FA", text: "#0F1A24", mutedText: "#4D5B69", primary: "#0F766E", primaryText: "#FFFFFF", border: "#E2E8EE" },
      fonts: { heading: "classic_serif", body: "sans" },
      radius: "sm",
      spacing: "comfortable",
      headings: "top",
      floatingActions: { call: true, whatsapp: false },
    },
    seo: { title: { ka: "სალონი ნინო" }, description: { ka: "სილამაზის სალონი ვაკეში" } },
    sections: [
      { id: "nav", type: "navigation", variant: "simple", props: { logo: { mediaId: MEDIA }, links: [{ label: { ka: "სერვისები" }, target: "services" }], cta: { kind: "phone", label: { ka: "დარეკვა" } } } },
      { id: "hero", type: "hero", variant: "split", props: { heading: { ka: "სილამაზე ვაკის გულში", en: "Beauty in the heart of Vake" }, image: null, primaryAction: { kind: "section", label: { ka: "ჩაწერა" }, target: "booking" }, secondaryAction: null } },
      { id: "services", type: "services", variant: "list", props: { heading: { ka: "სერვისები" }, items: [{ id: "s1", name: { ka: "თმის შეჭრა" }, price: { amount: 35, currency: "GEL", from: true }, durationMinutes: 45 }] } },
      { id: "booking", type: "booking", variant: "form", props: { heading: { ka: "ჩაეწერეთ" }, kind: "appointment" } },
      { id: "contact", type: "contact", variant: "split", props: { heading: { ka: "კონტაქტი" }, show: { phone: true, email: true, address: true, hours: true, socials: true, form: false } } },
      { id: "footer", type: "footer", variant: "simple", props: {} },
    ],
  };
}

function issuesOf(content: unknown): string[] {
  const result = websiteContentSchema.safeParse(content);
  return result.success ? [] : result.error.issues.map((i) => i.message);
}

describe("websiteContentSchema", () => {
  it("accepts a valid site", () => {
    expect(issuesOf(validContent())).toEqual([]);
  });

  it("rejects duplicate node ids", () => {
    const c = validContent();
    c.sections[2].id = "hero";
    expect(issuesOf(c)).toContain("duplicate_id:hero");
  });

  it("rejects links to sections that do not exist", () => {
    const c = validContent();
    c.sections.splice(3, 1); // remove booking, which the hero and nav point at
    expect(issuesOf(c)).toContain("unknown_target:booking");
  });

  it("requires navigation first and footer last", () => {
    const c = validContent();
    c.sections.reverse();
    expect(issuesOf(c)).toEqual(expect.arrayContaining(["navigation_must_be_first", "footer_must_be_last"]));
  });

  it("rejects empty text", () => {
    const c = validContent();
    (c.sections[1].props as { heading: object }).heading = { ka: "  " };
    expect(issuesOf(c)).toContain("empty_text");
  });

  it("only accepts uploaded media, never external image URLs", () => {
    const c = validContent() as unknown as { sections: { props: Record<string, unknown> }[] };
    c.sections[1].props.image = { mediaId: "https://evil.example/x.png" };
    expect(issuesOf(c).length).toBeGreaterThan(0);
  });

  it("only allows https links", () => {
    for (const href of ["http://example.ge", "javascript:alert(1)"]) {
      const c = validContent() as unknown as { sections: { props: Record<string, unknown> }[] };
      c.sections[1].props.secondaryAction = { kind: "url", label: { ka: "x" }, href };
      expect(issuesOf(c).length, href).toBeGreaterThan(0);
    }
  });

  it("does not accept phone numbers inside actions (they come from business info)", () => {
    const c = validContent() as unknown as { sections: { props: Record<string, unknown> }[] };
    c.sections[0].props.cta = { kind: "phone", label: { ka: "x" }, number: "+995 000" };
    const parsed = websiteContentSchema.parse(c);
    expect(JSON.stringify(parsed)).not.toContain("+995 000");
  });

  it("rejects prices with more than two decimals and unknown section types", () => {
    const c = validContent() as unknown as { sections: { type: string; props: { items?: { price: object }[] } }[] };
    c.sections[2].props.items![0].price = { amount: 10.555, currency: "GEL" };
    expect(issuesOf(c)).toContain("max_two_decimals");

    const d = validContent() as unknown as { sections: { type: string }[] };
    d.sections[2].type = "script";
    expect(issuesOf(d).length).toBeGreaterThan(0);
  });

  it("collects referenced media ids", () => {
    expect(collectMediaIds(validContent())).toEqual([MEDIA]);
  });
});
