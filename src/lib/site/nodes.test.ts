import { describe, expect, it } from "vitest";
import { assembleSite, planContent } from "./assemble";
import { websiteContentSchema, type SectionOf } from "./content-schema";
import { addableSections, addItem, addSection, canMove, canRemove, emptySections, locate, moveNode, moveSectionTo, nodeAt, removeNode, updateNode } from "./nodes";
import { salonBlueprint, salonCopy, salonMedia, salonSource } from "@/test/site-fixtures";

function content() {
  const source = salonSource();
  const plan = planContent(salonBlueprint(), source, salonMedia());
  return assembleSite(plan, source, salonMedia(), salonCopy());
}
const types = (c: ReturnType<typeof content>) => c.sections.map((s) => s.type);

describe("content nodes", () => {
  it("moves a section anywhere between the banner and the footer", () => {
    const c = content();
    const last = c.sections.length - 2;
    expect(types(moveSectionTo(c, 2, last))[last]).toBe(c.sections[2].type);
    expect(moveSectionTo(c, 2, last).sections).toHaveLength(c.sections.length);
    expect(moveSectionTo(c, 2, 0)).toBe(c);
    expect(moveSectionTo(c, 0, 3)).toBe(c);
    expect(moveSectionTo(c, 2, last + 1)).toBe(c);
  });

  it("asks for a description of every new person", () => {
    const c = content();
    const team = c.sections.findIndex((s) => s.type === "team");
    const added = addItem(c, team, "ka").content;
    const section = added.sections[team] as SectionOf<"team">;
    const last = section.props.members.length - 1;
    section.props.members[last].name = { ka: "მარიამი" };
    const issues = websiteContentSchema.safeParse(added).error?.issues ?? [];
    expect(issues.some((i) => i.path.join(".").startsWith(`sections.${team}.props.members.${last}.bio`))).toBe(true);
  });

  it("adds every kind of section above the footer, ready to be saved", () => {
    let c = content();
    const missing = addableSections(c);
    expect(missing).toContain("faq");
    expect(missing).not.toContain("hero");
    for (const type of missing) c = addSection(c, type, { ka: "სათაური" }, "table").content;
    expect(addableSections(c)).toEqual([]);
    expect(types(c).at(-1)).toBe("footer");
    expect(websiteContentSchema.safeParse(c).success).toBe(true);
  });

  it("finds sections with nothing in them, and menu categories without dishes", () => {
    let c = removeNode(content(), locate(content(), "services")!);
    expect(emptySections(c)).toEqual([]);
    for (const type of ["services", "gallery", "menu", "booking"] as const) if (addableSections(c).includes(type)) c = addSection(c, type, { ka: "სათაური" }, "table").content;
    expect(emptySections(c)).toEqual(expect.arrayContaining(["services", "menu"]));
    expect(emptySections(c)).not.toContain("booking");

    const menuIndex = c.sections.findIndex((s) => s.type === "menu");
    const category = addItem(c, menuIndex, "ka");
    expect(emptySections(category.content)).toContain("menu");
    const dish = addItem(category.content, menuIndex, "ka", { categoryIndex: 0 });
    expect(emptySections(dish.content)).not.toContain("menu");
  });

  it("asks for the text of a new about section before saving", () => {
    const c = content();
    const without = removeNode(c, locate(c, "about")!);
    const added = addSection(without, "about", { ka: "ჩვენ შესახებ" }, "appointment");
    expect(locate(added.content, added.id)).not.toBeNull();
    expect(websiteContentSchema.safeParse(added.content).success).toBe(false);
  });

  it("locates sections and list items by node id", () => {
    const c = content();
    expect(locate(c, "services")).toEqual({ kind: "section", sectionIndex: 3 });
    expect(locate(c, "s2")).toEqual({ kind: "item", sectionIndex: 3, list: "items", index: 1 });
    expect(locate(c, "nope")).toBeNull();
  });

  it("updates one item without touching anything else or mutating the input", () => {
    const c = content();
    const before = JSON.stringify(c);
    const loc = locate(c, "s1")!;
    const next = updateNode(c, loc, (n) => ({ ...n, name: { ka: "ახალი სახელი" }, id: "hacked" }));
    expect(JSON.stringify(c)).toBe(before);
    expect(nodeAt(next, loc)).toMatchObject({ id: "s1", name: { ka: "ახალი სახელი" } });
    const services = next.sections[3] as SectionOf<"services">;
    expect(services.props.items[1]).toEqual((c.sections[3] as SectionOf<"services">).props.items[1]);
  });

  it("moves sections only between the banner and the footer", () => {
    const c = content();
    expect(canMove(c, locate(c, "hero")!, 1)).toBe(false);
    expect(canMove(c, locate(c, "about")!, -1)).toBe(false); // would pass the hero
    const moved = moveNode(c, locate(c, "about")!, 1);
    expect(types(moved).slice(0, 4)).toEqual(["navigation", "hero", "services", "about"]);
    expect(canMove(c, locate(c, "map")!, 1)).toBe(false); // would pass the footer
  });

  it("keeps navigation, banner and footer", () => {
    const c = content();
    for (const id of ["navigation", "hero", "footer"]) expect(canRemove(c, locate(c, id)!)).toBe(false);
    expect(removeNode(c, locate(c, "hero")!)).toBe(c);
  });

  it("removing a section also removes links and buttons that led to it, so the site stays valid", () => {
    const c = content();
    const next = removeNode(c, locate(c, "booking")!);
    expect(types(next)).not.toContain("booking");
    const nav = next.sections[0] as SectionOf<"navigation">;
    const hero = next.sections[1] as SectionOf<"hero">;
    expect(nav.props.links.map((l) => l.target)).not.toContain("booking");
    expect(hero.props.primaryAction).toBeNull();
    expect(websiteContentSchema.safeParse(next).success).toBe(true);
  });

  it("adds a blank item with a fresh id that must be filled before it is valid", () => {
    const c = content();
    const { content: next, id } = addItem(c, 3, "ka", { afterIndex: 0 });
    const items = (next.sections[3] as SectionOf<"services">).props.items;
    expect(items.map((i) => i.id)).toEqual(["s1", id, "s2"]);
    expect(websiteContentSchema.safeParse(next).success).toBe(false);
    const filled = updateNode(next, locate(next, id)!, (n) => ({ ...n, name: { ka: "პედიკური" } }));
    expect(websiteContentSchema.safeParse(filled).success).toBe(true);
  });
});
