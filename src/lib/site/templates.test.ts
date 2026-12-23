import { describe, expect, it } from "vitest";
import { messagesFor } from "@/i18n/dictionaries";
import { BUSINESS_TYPES, FEATURES } from "@/lib/domain";
import { CATEGORY_FEATURES, FEATURE_EFFECTS, sanitizeFeatures } from "./catalog";
import { SECTION_TYPES } from "./content-schema";
import { contrastRatio, themeContrastIssues } from "./contrast";
import { builtInTemplates, planSite, STYLE_PRESETS } from "./templates";

const templates = builtInTemplates();
const CONTENT_SECTIONS = SECTION_TYPES.filter((t) => !["navigation", "hero", "footer"].includes(t));

describe("built-in templates", () => {
  it("have unique keys", () => {
    const keys = templates.map((t) => t.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("give every category at least two visually different templates", () => {
    for (const category of BUSINESS_TYPES) {
      const own = templates.filter((t) => t.category === category);
      expect(own.length, category).toBeGreaterThanOrEqual(2);
      const looks = own.map((t) => JSON.stringify([t.blueprint.theme, t.blueprint.variants]));
      expect(new Set(looks).size, category).toBe(own.length);
    }
  });

  it("open every design of a category with a layout of its own", () => {
    for (const category of BUSINESS_TYPES) {
      const heroes = templates.filter((t) => t.category === category).map((t) => t.blueprint.variants.hero);
      expect(new Set(heroes).size, category).toBe(heroes.length);
    }
  });

  it("give every category a modern design and kinds of its own, named in both languages", () => {
    for (const locale of ["ka", "en"] as const) {
      const names: Record<string, Record<string, { name: string }>> = messagesFor(locale).templateNames;
      for (const category of BUSINESS_TYPES) {
        const styles = templates.filter((t) => t.category === category).map((t) => t.style);
        expect(Object.keys(names[category]).sort(), category).toEqual([...styles].sort());
        expect(new Set(styles.map((style) => names[category][style].name)).size, category).toBe(styles.length);
        expect(styles, category).toContain("modern");
      }
    }
  });

  it("keep all text readable (WCAG AA)", () => {
    for (const t of templates) {
      expect(themeContrastIssues(t.blueprint.theme.colors), t.key).toEqual([]);
    }
  });

  it("keep buttons visible against both backgrounds", () => {
    for (const { key, blueprint } of templates) {
      const { primary, background, surface } = blueprint.theme.colors;
      expect(contrastRatio(primary, background), key).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(primary, surface), key).toBeGreaterThanOrEqual(3);
    }
  });

  it("keep the walls quiet, so only the main color stands out", () => {
    const strength = (hex: string) => {
      const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
      return Math.max(...channels) - Math.min(...channels);
    };
    for (const { key, blueprint } of templates) {
      expect(strength(blueprint.theme.colors.background), key).toBeLessThanOrEqual(30);
      expect(strength(blueprint.theme.colors.surface), key).toBeLessThanOrEqual(40);
    }
  });

  it("place every content section type somewhere in every order", () => {
    // Otherwise a selected feature would silently vanish from the site.
    for (const t of templates) {
      for (const type of CONTENT_SECTIONS) expect(t.blueprint.sectionOrder, `${t.key} ${type}`).toContain(type);
    }
  });

  it("style presets differ in more than color", () => {
    const shapes = Object.values(STYLE_PRESETS).map((p) =>
      JSON.stringify([p.theme.fonts, p.theme.radius, p.theme.spacing, p.theme.headings, p.variants.hero]),
    );
    expect(new Set(shapes).size).toBe(shapes.length);
  });
});

describe("category features", () => {
  it("recommend only features they offer, and offer only known features", () => {
    for (const category of BUSINESS_TYPES) {
      const { available, recommended } = CATEGORY_FEATURES[category];
      for (const f of recommended) expect(available, `${category} ${f}`).toContain(f);
      for (const f of available) expect(FEATURES).toContain(f);
    }
  });

  it("keep restaurant-only features away from other categories", () => {
    expect(CATEGORY_FEATURES.gym.available).not.toContain("menu");
    expect(CATEGORY_FEATURES.restaurant.available).not.toContain("memberships");
  });

  it("sanitizes a selection after a category change", () => {
    expect(sanitizeFeatures("gym", ["menu", "memberships", "about"])).toEqual(["about", "memberships"]);
    expect(sanitizeFeatures("gym", ["memberships"], ["memberships"])).toEqual([]);
  });

  it("map every feature to an effect", () => {
    for (const f of FEATURES) expect(FEATURE_EFFECTS[f], f).toBeDefined();
  });
});

describe("planSite", () => {
  const salon = templates.find((t) => t.key === "beauty_salon.elegant")!.blueprint;

  it("frames content with navigation, hero and footer in blueprint order", () => {
    const plan = planSite(salon, ["contact", "services", "about", "pricing"]);
    expect(plan.sections.map((s) => s.type)).toEqual(["navigation", "hero", "about", "services", "contact", "footer"]);
    expect(plan.sections.find((s) => s.type === "services")!.variant).toBe("list");
  });

  it("adds a contact section for a contact form, and floating buttons", () => {
    const plan = planSite(salon, ["contact_form", "call_button"]);
    expect(plan.sections.map((s) => s.type)).toContain("contact");
    expect(plan.contactOptions).toEqual({ form: true, socials: false });
    expect(plan.floatingActions).toEqual({ call: true, whatsapp: false });
  });

  it("uses a table booking for restaurants", () => {
    const restaurant = templates.find((t) => t.key === "restaurant.warm")!.blueprint;
    const plan = planSite(restaurant, ["menu", "table_reservations"]);
    expect(plan.sections.find((s) => s.type === "booking")).toMatchObject({ bookingKind: "table" });
    expect(plan.sections.map((s) => s.type)).toEqual(["navigation", "hero", "menu", "booking", "footer"]);
  });
});
