import { describe, expect, it } from "vitest";
import { EMPTY_DETAILS } from "@/lib/validation/details";
import { salonBlueprint, salonCopy, salonMedia, salonSource } from "@/test/site-fixtures";
import { assembleSite, planContent, siteCopySchema, type SiteSource } from "./assemble";
import { themeContrastIssues } from "./contrast";
import type { SectionOf } from "./content-schema";

function build(source: SiteSource = salonSource(), media = salonMedia()) {
  const plan = planContent(salonBlueprint(), source, media);
  return { plan, content: assembleSite(plan, source, media, salonCopy(plan.languages)) };
}

function section(content: ReturnType<typeof build>["content"], type: string) {
  return content.sections.find((s) => s.type === type)!;
}

describe("planContent", () => {
  it("leaves out sections that would have nothing real to show", () => {
    const source = salonSource({
      businessInfo: { workingHours: [], socialLinks: [] },
      details: { ...EMPTY_DETAILS },
      selectedFeatures: ["about", "services", "team", "gallery", "map", "faq"],
    });
    const types = planContent(salonBlueprint(), source, []).sections.map((s) => s.type);
    // No description, no services, no team, no photos, no address, no FAQ entered.
    expect(types).toEqual(["navigation", "hero", "footer"]);
  });

  it("keeps the template's section order and the owner's selection", () => {
    expect(build().plan.sections.map((s) => s.type)).toEqual([
      "navigation", "hero", "about", "services", "team", "gallery", "booking", "contact", "map", "footer",
    ]);
  });

  it("turns off phone buttons when there is no phone number", () => {
    const source = salonSource({ businessInfo: { address: "x", workingHours: [], socialLinks: [] } });
    expect(planContent(salonBlueprint(), source, []).theme.floatingActions).toEqual({ call: false, whatsapp: false });
  });
});

describe("assembleSite", () => {
  it("copies the owner's services, prices and durations exactly", () => {
    const services = section(build().content, "services") as unknown as SectionOf<"services">;
    expect(services.props.items).toEqual([
      { id: "s1", name: { ka: "თმის შეჭრა" }, price: { amount: 30, currency: "GEL", from: true }, durationMinutes: 45 },
      { id: "s2", name: { ka: "მანიკური" } },
    ]);
  });

  it("puts the photo the owner chose on a service, and skips one that no longer exists", () => {
    const source = salonSource();
    const photo = salonMedia()[3].id;
    source.details.services[0].photoMediaId = photo;
    source.details.services[1].photoMediaId = "65a1b2c3d4e5f60718293aff";
    const services = section(build(source).content, "services") as unknown as SectionOf<"services">;
    expect(services.props.items.map((i) => i.image?.mediaId)).toEqual([photo, undefined]);
  });

  it("places images by role and links team photos", () => {
    const { content } = build();
    const nav = section(content, "navigation") as unknown as SectionOf<"navigation">;
    const hero = section(content, "hero") as unknown as SectionOf<"hero">;
    const team = section(content, "team") as unknown as SectionOf<"team">;
    expect(nav.props.logo).toEqual({ mediaId: "65a1b2c3d4e5f60718293a4a" });
    expect(hero.props.image).toEqual({ mediaId: "65a1b2c3d4e5f60718293a4b" });
    expect(team.props.members[0].photo).toEqual({ mediaId: "65a1b2c3d4e5f60718293a4c" });
  });

  it("points buttons at sections that exist", () => {
    const hero = section(build().content, "hero") as unknown as SectionOf<"hero">;
    expect(hero.props.primaryAction).toMatchObject({ kind: "section", target: "booking" });
    expect(hero.props.secondaryAction).toMatchObject({ kind: "section", target: "services" });
  });

  it("groups a flat menu by category in first-seen order", () => {
    const source = salonSource({
      businessType: "restaurant",
      selectedFeatures: ["menu"],
      details: {
        ...EMPTY_DETAILS,
        menu: [
          { id: "d1", category: "სალათები", name: "ქართული სალათი", price: 12 },
          { id: "d2", category: "ცხელი კერძები", name: "ხინკალი", price: 1.5 },
          { id: "d3", category: "სალათები", name: "ცეზარი" },
        ],
      },
    });
    const plan = planContent(salonBlueprint(), source, []);
    const copy = { ...salonCopy(), sections: { menu: { navLabel: { ka: "მენიუ" }, heading: { ka: "მენიუ" }, intro: { ka: "x" } } } };
    const menu = assembleSite(plan, source, [], copy).sections.find((s) => s.type === "menu") as SectionOf<"menu">;
    expect(menu.props.categories.map((c) => [c.name.ka, c.items.map((i) => i.id)])).toEqual([
      ["სალათები", ["d1", "d3"]],
      ["ცხელი კერძები", ["d2"]],
    ]);
  });

  it("falls back to safe text when the AI leaves a required field blank", () => {
    const source = salonSource();
    const media = salonMedia();
    const plan = planContent(salonBlueprint(), source, media);
    const copy = salonCopy();
    copy.hero.heading = { ka: "   " };
    const hero = assembleSite(plan, source, media, copy).sections.find((s) => s.type === "hero") as SectionOf<"hero">;
    expect(hero.props.heading).toEqual({ ka: "სალონი ნინო" });
  });
});

describe("theme from owner preferences", () => {
  it("uses the brand color with readable button text", () => {
    const { theme } = planContent(salonBlueprint(), salonSource({ designPreferences: { colors: ["#F2C94C"] } }), []);
    expect(theme.colors.primary).toBe("#F2C94C");
    expect(theme.colors.primaryText).toBe("#111111");
    expect(themeContrastIssues(theme.colors)).toEqual([]);
  });

  it("switches to dark mode and to the preferred font", () => {
    const { theme } = planContent(salonBlueprint(), salonSource({ designPreferences: { theme: "dark", fontStyle: "modern" } }), []);
    expect(theme.mode).toBe("dark");
    expect(theme.fonts.heading).toBe("modern_sans");
    expect(themeContrastIssues(theme.colors)).toEqual([]);
  });
});

describe("siteCopySchema", () => {
  it("requires every site language", () => {
    const plan = planContent(salonBlueprint(), salonSource({ secondaryLanguage: "en" }), salonMedia());
    const schema = siteCopySchema(plan);
    expect(schema.safeParse(salonCopy(["ka", "en"])).success).toBe(true);
    expect(schema.safeParse(salonCopy(["ka"])).success).toBe(false);
  });
});
