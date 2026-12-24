import { describe, expect, it } from "vitest";
import { salonBlueprint, salonCopy, salonMedia, salonSource } from "@/test/site-fixtures";
import { applyEditOperations, editOperation, editOperationsSchema, type EditOperation } from "./ai-edit";
import { assembleSite, planContent } from "./assemble";
import type { SectionOf } from "./content-schema";

const media = salonMedia();
function content() {
  const plan = planContent(salonBlueprint(), salonSource(), media);
  return assembleSite(plan, salonSource(), media, salonCopy());
}
const opts = (selection: string[]) => ({ selection, languages: ["ka" as const], mediaIds: new Set(media.map((m) => m.id)) });
const hero = (c: ReturnType<typeof content>) => c.sections.find((s) => s.type === "hero") as SectionOf<"hero">;
const services = (c: ReturnType<typeof content>) => c.sections.find((s) => s.type === "services") as SectionOf<"services">;

describe("applyEditOperations", () => {
  it("rewrites text inside the selection", () => {
    const c = content();
    const r = applyEditOperations(c, [{ op: "set_text", nodeId: "hero", field: "heading", value: { ka: "ახალი სათაური" } }], opts(["hero"]));
    expect(hero(r.content).props.heading).toEqual({ ka: "ახალი სათაური" });
    expect(r.changed).toEqual(["hero"]);
    expect(r.rejected).toEqual([]);
  });

  it("allows items inside a selected section, but nothing outside the selection", () => {
    const c = content();
    const ops: EditOperation[] = [
      { op: "set_text", nodeId: "s1", field: "description", value: { ka: "ახალი აღწერა" } },
      { op: "set_text", nodeId: "hero", field: "heading", value: { ka: "არა" } },
    ];
    const r = applyEditOperations(c, ops, opts(["services"]));
    expect(services(r.content).props.items[0].description).toEqual({ ka: "ახალი აღწერა" });
    expect(hero(r.content).props.heading).toEqual(hero(c).props.heading);
    expect(r.rejected.map((x) => x.reason)).toEqual(["outside_selection"]);
  });

  it("never changes prices, numbers or where buttons lead", () => {
    const c = content();
    const ops = [
      { op: "set_text", nodeId: "s1", field: "price", value: { ka: "1" } },
      { op: "set_text", nodeId: "s1", field: "durationMinutes", value: { ka: "1" } },
      { op: "set_text", nodeId: "hero", field: "primaryAction", value: { ka: "დაგვირეკეთ" } },
    ] as EditOperation[];
    const r = applyEditOperations(c, ops, opts([]));
    expect(services(r.content).props.items[0].price).toEqual(services(c).props.items[0].price);
    expect(r.rejected.map((x) => x.reason)).toEqual(["field_not_editable", "field_not_editable"]);
    // The button label changed; its target did not.
    expect(hero(r.content).props.primaryAction).toEqual({ ...hero(c).props.primaryAction, label: { ka: "დაგვირეკეთ" } });
  });

  it("accepts only real layouts and the owner's own photos", () => {
    const c = content();
    const r = applyEditOperations(
      c,
      [
        { op: "set_variant", sectionId: "services", variant: "cards" },
        { op: "set_variant", sectionId: "hero", variant: "spaceship" },
        { op: "set_image", nodeId: "hero", field: "image", mediaId: "65a1b2c3d4e5f60718293a4d" },
        { op: "set_image", nodeId: "about", field: "image", mediaId: "000000000000000000000000" },
      ],
      opts([]),
    );
    expect(services(r.content).variant).toBe("cards");
    expect(hero(r.content).props.image).toEqual({ mediaId: "65a1b2c3d4e5f60718293a4d" });
    expect(r.rejected.map((x) => x.reason)).toEqual(["unknown_variant", "invalid_image"]);
  });

  it("changes the theme only for whole-site requests, and only if text stays readable", () => {
    const c = content();
    const theme = {
      op: "set_theme" as const,
      colors: { background: null, surface: null, text: null, mutedText: null, primary: "#7A2E3B", primaryText: "#FFFFFF", border: null, accent: null },
      headingFont: "modern_sans" as const,
      bodyFont: null,
      radius: "md" as const,
      spacing: null,
    };
    expect(applyEditOperations(c, [theme], opts(["hero"])).rejected[0].reason).toBe("theme_needs_whole_site");

    const r = applyEditOperations(c, [theme], opts([]));
    expect(r.content.theme).toMatchObject({ colors: { primary: "#7A2E3B" }, fonts: { heading: "modern_sans" }, radius: "md" });

    const unreadable = { ...theme, colors: { ...theme.colors, text: c.theme.colors.background } };
    expect(applyEditOperations(c, [unreadable], opts([])).rejected[0].reason).toBe("unreadable_colors");
  });

  it("keeps the banner and footer, and removes links to removed sections", () => {
    const c = content();
    const r = applyEditOperations(c, [{ op: "remove", nodeId: "hero" }, { op: "remove", nodeId: "booking" }], opts([]));
    expect(r.content.sections.map((s) => s.type)).toContain("hero");
    expect(r.content.sections.map((s) => s.type)).not.toContain("booking");
    expect(r.rejected.map((x) => x.reason)).toEqual(["cannot_remove"]);
  });

  it("drops empty text and other languages than the site's", () => {
    const c = content();
    const r = applyEditOperations(c, [{ op: "set_text", nodeId: "hero", field: "heading", value: { ka: "  " } }], opts(["hero"]));
    expect(r.rejected[0].reason).toBe("empty_text");
    const schema = editOperationsSchema(["ka"]);
    expect(schema.safeParse({ summary: { ka: "x" }, operations: [] }).success).toBe(true);
    expect(schema.safeParse({ summary: { en: "x" }, operations: [] }).success).toBe(false);
  });

  it("leaves everything outside the edited node byte-identical", () => {
    const c = content();
    const r = applyEditOperations(
      c,
      [
        { op: "set_text", nodeId: "s2", field: "description", value: { ka: "ახალი" } },
        { op: "set_variant", sectionId: "services", variant: "cards" },
      ],
      opts(["services"]),
    );
    const others = (x: typeof c) => JSON.stringify({ ...x, sections: x.sections.filter((s) => s.id !== "services") });
    expect(others(r.content)).toBe(others(c));
    const items = (x: typeof c) => services(x).props.items.filter((i) => i.id !== "s2");
    expect(JSON.stringify(items(r.content))).toBe(JSON.stringify(items(c)));
  });

  it("counts whole-site requests as major", () => {
    expect(editOperation([])).toBe("major_edit");
    expect(editOperation(["hero"])).toBe("edit");
  });
});
