import type { SiteLocale } from "@/lib/domain";
import { SECTION_TYPES, SECTION_VARIANTS, type LocalizedText, type Section, type SectionType, type WebsiteContent } from "./content-schema";

/**
 * Locating and changing parts of website content by node id (the
 * `data-node-id` the renderer puts on sections and list items). Every
 * function returns new content and never mutates its input, which is what
 * makes undo/redo a matter of keeping old values.
 */

/** Repeatable list of each section type, if it has one. Menu dishes live one level deeper. */
export const ITEM_LISTS: Partial<Record<SectionType, string>> = {
  services: "items",
  products: "items",
  offers: "items",
  team: "members",
  reviews: "items",
  faq: "items",
  menu: "categories",
  memberships: "plans",
  schedule: "entries",
};

/** Sections whose position and presence are fixed. */
const FIXED: SectionType[] = ["navigation", "hero", "footer"];

export type NodeLocation =
  | { kind: "section"; sectionIndex: number }
  | { kind: "item"; sectionIndex: number; list: string; index: number }
  /** A dish inside a menu category. */
  | { kind: "menu_item"; sectionIndex: number; categoryIndex: number; index: number };

type Item = { id: string } & Record<string, unknown>;

function listOf(section: Section): Item[] {
  const key = ITEM_LISTS[section.type];
  return key ? ((section.props as Record<string, unknown>)[key] as Item[]) : [];
}

export function locate(content: WebsiteContent, nodeId: string): NodeLocation | null {
  for (const [sectionIndex, section] of content.sections.entries()) {
    if (section.id === nodeId) return { kind: "section", sectionIndex };
    const key = ITEM_LISTS[section.type];
    if (!key) continue;
    const items = listOf(section);
    const index = items.findIndex((i) => i.id === nodeId);
    if (index >= 0) return { kind: "item", sectionIndex, list: key, index };
    if (section.type === "menu") {
      for (const [categoryIndex, category] of section.props.categories.entries()) {
        const dish = category.items.findIndex((i) => i.id === nodeId);
        if (dish >= 0) return { kind: "menu_item", sectionIndex, categoryIndex, index: dish };
      }
    }
  }
  return null;
}

/** Sections that would show visitors a heading with nothing under it, or a menu category without dishes. */
export function emptySections(content: WebsiteContent): SectionType[] {
  return content.sections
    .filter((s) => {
      if (s.type === "gallery") return s.props.images.length === 0;
      if (s.type === "menu" && s.props.categories.some((c) => c.items.length === 0)) return true;
      return s.type in ITEM_LISTS && listOf(s).length === 0;
    })
    .map((s) => s.type);
}

/** The section containing a node. */
export function sectionOf(content: WebsiteContent, loc: NodeLocation): Section {
  return content.sections[loc.sectionIndex];
}

/** The object a location points at (a section, or one list item). */
export function nodeAt(content: WebsiteContent, loc: NodeLocation): Record<string, unknown> {
  const section = content.sections[loc.sectionIndex];
  if (loc.kind === "section") return section as unknown as Record<string, unknown>;
  if (loc.kind === "item") return listOf(section)[loc.index];
  const menu = section as Extract<Section, { type: "menu" }>;
  return menu.props.categories[loc.categoryIndex].items[loc.index] as unknown as Record<string, unknown>;
}

/** Returns content with the list holding `loc` replaced by `edit(list)`. */
function editList(content: WebsiteContent, loc: Exclude<NodeLocation, { kind: "section" }>, edit: (list: Item[]) => Item[]) {
  const next = structuredClone(content);
  const section = next.sections[loc.sectionIndex] as unknown as { props: Record<string, unknown> };
  if (loc.kind === "item") {
    section.props[loc.list] = edit(section.props[loc.list] as Item[]);
  } else {
    const categories = section.props.categories as { items: Item[] }[];
    categories[loc.categoryIndex].items = edit(categories[loc.categoryIndex].items);
  }
  return next;
}

/** Replaces the node at `loc` with `update(node)`. Ids cannot be changed this way. */
export function updateNode(
  content: WebsiteContent,
  loc: NodeLocation,
  update: (node: Record<string, unknown>) => Record<string, unknown>,
): WebsiteContent {
  if (loc.kind === "section") {
    const next = structuredClone(content);
    const current = next.sections[loc.sectionIndex] as unknown as Record<string, unknown>;
    next.sections[loc.sectionIndex] = { ...update(current), id: current.id, type: current.type } as unknown as Section;
    return next;
  }
  return editList(content, loc, (list) => list.map((item, i) => (i === loc.index ? { ...update(item), id: item.id } : item)));
}

/** Range of sections that may move: everything between hero and footer. */
function movableRange(content: WebsiteContent): [number, number] {
  const first = content.sections.findIndex((s) => !FIXED.includes(s.type));
  const footer = content.sections.findIndex((s) => s.type === "footer");
  return [first < 0 ? content.sections.length : first, (footer < 0 ? content.sections.length : footer) - 1];
}

/** Moves a section to another place in the list; places outside the movable range are ignored. */
export function moveSectionTo(content: WebsiteContent, from: number, to: number): WebsiteContent {
  const [first, last] = movableRange(content);
  if (from === to || Math.min(from, to) < first || Math.max(from, to) > last) return content;
  const next = structuredClone(content);
  const [moved] = next.sections.splice(from, 1);
  next.sections.splice(to, 0, moved);
  return next;
}

/** Kinds of section the page does not have yet. */
export function addableSections(content: WebsiteContent): SectionType[] {
  return SECTION_TYPES.filter((type) => !FIXED.includes(type) && !content.sections.some((s) => s.type === type));
}

export function canMove(content: WebsiteContent, loc: NodeLocation, direction: -1 | 1): boolean {
  if (loc.kind === "section") {
    const [from, to] = movableRange(content);
    const target = loc.sectionIndex + direction;
    return loc.sectionIndex >= from && loc.sectionIndex <= to && target >= from && target <= to;
  }
  const list = loc.kind === "item" ? listOf(sectionOf(content, loc)) : (nodeListOfMenu(content, loc) ?? []);
  const target = loc.index + direction;
  return target >= 0 && target < list.length;
}

function nodeListOfMenu(content: WebsiteContent, loc: Extract<NodeLocation, { kind: "menu_item" }>) {
  const menu = content.sections[loc.sectionIndex] as Extract<Section, { type: "menu" }>;
  return menu.props.categories[loc.categoryIndex]?.items;
}

function swap<T>(list: T[], a: number, b: number): T[] {
  const next = [...list];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function moveNode(content: WebsiteContent, loc: NodeLocation, direction: -1 | 1): WebsiteContent {
  if (!canMove(content, loc, direction)) return content;
  if (loc.kind === "section") {
    return { ...structuredClone(content), sections: swap(structuredClone(content.sections), loc.sectionIndex, loc.sectionIndex + direction) };
  }
  return editList(content, loc, (list) => swap(list, loc.index, loc.index + direction));
}

/** The node one level up: an item's section or a dish's category; null for a section. */
export function parentNodeId(content: WebsiteContent, loc: NodeLocation): string | null {
  if (loc.kind === "section") return null;
  const section = sectionOf(content, loc);
  if (loc.kind === "item") return section.id;
  return (section as Extract<Section, { type: "menu" }>).props.categories[loc.categoryIndex].id;
}

export function canRemove(content: WebsiteContent, loc: NodeLocation): boolean {
  return loc.kind !== "section" || !FIXED.includes(content.sections[loc.sectionIndex].type);
}

/** Removes a node. Removing a section also drops menu links and buttons that led to it. */
export function removeNode(content: WebsiteContent, loc: NodeLocation): WebsiteContent {
  if (!canRemove(content, loc)) return content;
  if (loc.kind !== "section") return editList(content, loc, (list) => list.filter((_, i) => i !== loc.index));

  const removed = content.sections[loc.sectionIndex].id;
  const next = structuredClone(content);
  next.sections = next.sections.filter((_, i) => i !== loc.sectionIndex);
  const pointsAt = (action: unknown) =>
    Boolean(action && typeof action === "object" && (action as { kind?: string; target?: string }).kind === "section" && (action as { target?: string }).target === removed);

  for (const section of next.sections) {
    if (section.type === "navigation") {
      section.props.links = section.props.links.filter((l) => l.target !== removed);
      if (pointsAt(section.props.cta)) section.props.cta = null;
    }
    if (section.type === "hero") {
      if (pointsAt(section.props.primaryAction)) section.props.primaryAction = null;
      if (pointsAt(section.props.secondaryAction)) section.props.secondaryAction = null;
    }
  }
  return next;
}

/** A fresh node id that is not used anywhere in the content. */
export function newNodeId(content: WebsiteContent, prefix: string): string {
  const used = JSON.stringify(content);
  for (;;) {
    const id = `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
    if (!used.includes(`"${id}"`)) return id;
  }
}

const blank = (language: SiteLocale) => ({ [language]: "" });

/** Empty item for a list; required text starts blank and must be filled before the site saves. */
export function blankItem(type: SectionType, id: string, language: SiteLocale): Item {
  switch (type) {
    case "services":
    case "products":
      return { id, name: blank(language) };
    case "offers":
      return { id, title: blank(language) };
    case "team":
      return { id, name: blank(language), bio: blank(language), photo: null };
    case "reviews":
      return { id, author: "", text: blank(language) };
    case "faq":
      return { id, question: blank(language), answer: blank(language) };
    case "menu":
      return { id, name: blank(language), items: [] };
    case "memberships":
      return { id, name: blank(language), price: { amount: 0, currency: "GEL", from: false }, period: "month", features: [], highlighted: false };
    case "schedule":
      return { id, day: 0, start: "10:00", end: "11:00", name: blank(language) };
    default:
      throw new Error(`Section ${type} has no list`);
  }
}

/** Adds an empty item after `afterIndex` (or at the end) of a section's list, or of a menu category. */
export function addItem(
  content: WebsiteContent,
  sectionIndex: number,
  language: SiteLocale,
  options: { afterIndex?: number; categoryIndex?: number } = {},
): { content: WebsiteContent; id: string } {
  const section = content.sections[sectionIndex];
  const id = newNodeId(content, "item");
  const insert = (list: Item[], item: Item) => {
    const at = options.afterIndex === undefined ? list.length : options.afterIndex + 1;
    return [...list.slice(0, at), item, ...list.slice(at)];
  };
  if (section.type === "menu" && options.categoryIndex !== undefined) {
    const loc = { kind: "menu_item" as const, sectionIndex, categoryIndex: options.categoryIndex, index: 0 };
    return { content: editList(content, loc, (list) => insert(list, { id, name: blank(language) })), id };
  }
  const list = ITEM_LISTS[section.type];
  if (!list) return { content, id };
  const loc = { kind: "item" as const, sectionIndex, list, index: 0 };
  return { content: editList(content, loc, (items) => insert(items, blankItem(section.type, id, language))), id };
}

/** Starting contents of a new section: nothing about the business is made up. */
function blankProps(type: SectionType, heading: LocalizedText, booking: "appointment" | "table"): Record<string, unknown> {
  const list = ITEM_LISTS[type];
  if (list) return { heading, [list]: [] };
  switch (type) {
    case "about":
      return { heading, body: Object.fromEntries(Object.keys(heading).map((l) => [l, ""])), image: null, highlights: [] };
    case "gallery":
      return { heading, images: [] };
    case "booking":
      return { heading, kind: booking };
    case "contact":
      return { heading, show: { phone: true, email: true, address: true, hours: true, socials: true, form: true } };
    case "map":
      return { heading };
    default:
      throw new Error(`Section ${type} cannot be added`);
  }
}

/** Adds an empty section above the footer. */
export function addSection(
  content: WebsiteContent,
  type: SectionType,
  heading: LocalizedText,
  booking: "appointment" | "table",
): { content: WebsiteContent; id: string } {
  const id = locate(content, type) ? newNodeId(content, type) : type;
  const section = { id, type, variant: SECTION_VARIANTS[type][0], props: blankProps(type, heading, booking) } as unknown as Section;
  const next = structuredClone(content);
  next.sections.splice(movableRange(content)[1] + 1, 0, section);
  return { content: next, id };
}
