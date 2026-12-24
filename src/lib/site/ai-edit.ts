import { z } from "zod";
import type { SiteLocale } from "@/lib/domain";
import {
  BODY_FONTS,
  HEADING_FONTS,
  SECTION_VARIANTS,
  websiteContentSchema,
  type LocalizedText,
  type Section,
  type SectionOf,
  type WebsiteContent,
} from "./content-schema";
import { themeContrastIssues } from "./contrast";
import { ITEM_FIELDS, MENU_ITEM_FIELDS, SECTION_FIELDS, type EditorField } from "./editor-fields";
import { ITEM_LISTS, canMove, canRemove, locate, moveNode, nodeAt, removeNode, updateNode, type NodeLocation } from "./nodes";

/**
 * AI editing works by proposing a short list of operations; this module
 * decides which are allowed and applies them. The AI never writes content
 * directly, and never touches prices, numbers or business facts: only
 * wording, layout, images from the owner's uploads, order, and (for
 * whole-site requests) the theme.
 */

const hex = z.string().regex(/^#[\da-f]{6}$/i);

export function editOperationsSchema(languages: SiteLocale[]) {
  // Keyed by the site's languages only; typed loosely so one type serves ka-only and bilingual sites.
  const text = z.object(Object.fromEntries(languages.map((l) => [l, z.string()])) as Record<string, z.ZodString>);
  const operation = z.discriminatedUnion("op", [
    z.object({ op: z.literal("set_text"), nodeId: z.string(), field: z.string(), value: text }),
    z.object({ op: z.literal("set_variant"), sectionId: z.string(), variant: z.string() }),
    z.object({ op: z.literal("set_image"), nodeId: z.string(), field: z.string(), mediaId: z.string().nullable() }),
    z.object({ op: z.literal("move"), nodeId: z.string(), direction: z.enum(["up", "down"]) }),
    z.object({ op: z.literal("remove"), nodeId: z.string() }),
    z.object({
      op: z.literal("set_theme"),
      // Nullable rather than optional: every key present, null meaning "leave as is".
      colors: z.object({
        background: hex.nullable(),
        surface: hex.nullable(),
        text: hex.nullable(),
        mutedText: hex.nullable(),
        primary: hex.nullable(),
        primaryText: hex.nullable(),
        border: hex.nullable(),
        accent: hex.nullable(),
      }),
      headingFont: z.enum(HEADING_FONTS).nullable(),
      bodyFont: z.enum(BODY_FONTS).nullable(),
      radius: z.enum(["none", "sm", "md", "lg"]).nullable(),
      spacing: z.enum(["compact", "comfortable", "spacious"]).nullable(),
    }),
  ]);
  return z.object({
    /** Short explanation for the owner, in every site language. */
    summary: text,
    operations: z.array(operation).max(30),
  });
}
export type EditProposal = z.infer<ReturnType<typeof editOperationsSchema>>;
export type EditOperation = EditProposal["operations"][number];

export interface ApplyOptions {
  /** Node ids the owner selected. Empty means the whole website. */
  selection: string[];
  languages: SiteLocale[];
  /** This website's uploaded images. */
  mediaIds: Set<string>;
}

export interface ApplyResult {
  content: WebsiteContent;
  /** Node ids the proposal changed, for highlighting. `theme` when the theme changed. */
  changed: string[];
  /** Operations that were not allowed or did not apply, for logging. */
  rejected: { operation: EditOperation; reason: string }[];
}

/** Fields of a node that the AI may edit, by node location. */
function fieldsAt(content: WebsiteContent, loc: NodeLocation): EditorField[] {
  const section = content.sections[loc.sectionIndex];
  if (loc.kind === "section") return SECTION_FIELDS[section.type];
  if (loc.kind === "menu_item") return MENU_ITEM_FIELDS;
  return ITEM_FIELDS[section.type] ?? [];
}

/** Whether a node lies inside the selection: itself, or inside a selected section or menu category. */
function inScope(content: WebsiteContent, nodeId: string, selection: string[]): boolean {
  if (selection.length === 0) return true;
  if (selection.includes(nodeId)) return true;
  const loc = locate(content, nodeId);
  if (!loc) return false;
  const section = content.sections[loc.sectionIndex];
  if (selection.includes(section.id)) return true;
  if (loc.kind === "menu_item" && section.type === "menu") {
    return selection.includes(section.props.categories[loc.categoryIndex].id);
  }
  return false;
}

function cleanText(value: Record<string, string>, languages: SiteLocale[]): LocalizedText | null {
  const entries = languages.map((l) => [l, value[l]?.trim() ?? ""] as const).filter(([, v]) => v);
  return entries.length ? (Object.fromEntries(entries) as LocalizedText) : null;
}

/**
 * Applies the allowed operations and validates the result. Throws when the
 * resulting site would be invalid, so a bad proposal is never offered.
 */
export function applyEditOperations(content: WebsiteContent, operations: EditOperation[], options: ApplyOptions): ApplyResult {
  let next = content;
  const changed = new Set<string>();
  const rejected: ApplyResult["rejected"] = [];
  const reject = (operation: EditOperation, reason: string) => rejected.push({ operation, reason });

  for (const op of operations) {
    if (op.op === "set_theme") {
      if (options.selection.length > 0) {
        reject(op, "theme_needs_whole_site");
        continue;
      }
      const colors = { ...next.theme.colors };
      for (const [key, value] of Object.entries(op.colors)) if (value) colors[key as keyof typeof colors] = value.toUpperCase();
      if (themeContrastIssues(colors).length) {
        reject(op, "unreadable_colors");
        continue;
      }
      next = {
        ...next,
        theme: {
          ...next.theme,
          colors,
          fonts: { heading: op.headingFont ?? next.theme.fonts.heading, body: op.bodyFont ?? next.theme.fonts.body },
          radius: op.radius ?? next.theme.radius,
          spacing: op.spacing ?? next.theme.spacing,
        },
      };
      changed.add("theme");
      continue;
    }

    const nodeId = op.op === "set_variant" ? op.sectionId : op.nodeId;
    if (!inScope(next, nodeId, options.selection)) {
      reject(op, "outside_selection");
      continue;
    }
    const loc = locate(next, nodeId);
    if (!loc) {
      reject(op, "unknown_node");
      continue;
    }

    switch (op.op) {
      case "set_text": {
        const field = fieldsAt(next, loc).find((f) => f.key === op.field);
        const value = cleanText(op.value, options.languages);
        if (!field || !["text", "textarea", "action"].includes(field.kind)) {
          reject(op, "field_not_editable");
          break;
        }
        if (!value) {
          reject(op, "empty_text");
          break;
        }
        next = updateNode(next, loc, (node) => {
          const target = loc.kind === "section" ? { ...(node.props as Record<string, unknown>) } : { ...node };
          if (field.kind === "action") {
            // Only the label: where a button leads stays under the site's control.
            const action = target[field.key] as { label: LocalizedText } | null;
            if (!action) return node;
            target[field.key] = { ...action, label: value };
          } else {
            target[field.key] = value;
          }
          return loc.kind === "section" ? { ...node, props: target } : target;
        });
        changed.add(nodeId);
        break;
      }
      case "set_variant": {
        const section = nodeAt(next, loc) as unknown as Section;
        if (loc.kind !== "section" || !(SECTION_VARIANTS[section.type] as readonly string[]).includes(op.variant)) {
          reject(op, "unknown_variant");
          break;
        }
        next = updateNode(next, loc, (node) => ({ ...node, variant: op.variant }));
        changed.add(nodeId);
        break;
      }
      case "set_image": {
        const field = fieldsAt(next, loc).find((f) => f.key === op.field && f.kind === "image");
        if (!field || (op.mediaId !== null && !options.mediaIds.has(op.mediaId))) {
          reject(op, "invalid_image");
          break;
        }
        const image = op.mediaId === null ? (field.optional ? undefined : null) : { mediaId: op.mediaId };
        next = updateNode(next, loc, (node) => {
          const target = loc.kind === "section" ? { ...(node.props as Record<string, unknown>) } : { ...node };
          if (image === undefined) delete target[field.key];
          else target[field.key] = image;
          return loc.kind === "section" ? { ...node, props: target } : target;
        });
        changed.add(nodeId);
        break;
      }
      case "move": {
        const direction = op.direction === "up" ? -1 : 1;
        if (!canMove(next, loc, direction)) {
          reject(op, "cannot_move");
          break;
        }
        next = moveNode(next, loc, direction);
        changed.add(nodeId);
        break;
      }
      case "remove": {
        if (!canRemove(next, loc)) {
          reject(op, "cannot_remove");
          break;
        }
        next = removeNode(next, loc);
        changed.add(nodeId);
        break;
      }
    }
  }

  // Throws a ZodError if anything is invalid; the caller treats that as unusable output.
  return { content: websiteContentSchema.parse(next), changed: [...changed], rejected };
}

/** What the AI sees of one editable node: current values of the fields it may change. */
export interface NodeBrief {
  nodeId: string;
  kind: "section" | "item";
  sectionType: string;
  variant?: string;
  availableVariants?: readonly string[];
  /** Field key → current text, per language. Buttons: their label only. */
  text: Record<string, unknown>;
  /** Image field key → current photo id or null. */
  images?: Record<string, string | null>;
  /** Shown so wording fits, but read-only (prices, durations, names of people, dates). */
  facts?: Record<string, unknown>;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canRemove: boolean;
}

const FACT_KINDS = new Set(["plain", "price", "required_price", "minutes", "period", "day", "time", "date", "rating"]);

function brief(content: WebsiteContent, nodeId: string): NodeBrief | null {
  const loc = locate(content, nodeId);
  if (!loc) return null;
  const section = content.sections[loc.sectionIndex];
  const node = nodeAt(content, loc);
  const values = loc.kind === "section" ? (node.props as Record<string, unknown>) : node;
  const text: Record<string, unknown> = {};
  const images: Record<string, string | null> = {};
  const facts: Record<string, unknown> = {};
  for (const field of fieldsAt(content, loc)) {
    const value = values[field.key];
    if (field.kind === "text" || field.kind === "textarea") text[field.key] = value ?? null;
    else if (field.kind === "action") {
      if (value) text[field.key] = (value as { label: LocalizedText }).label;
    } else if (field.kind === "image") images[field.key] = (value as { mediaId: string } | null | undefined)?.mediaId ?? null;
    else if (FACT_KINDS.has(field.kind) && value !== undefined && value !== null) facts[field.key] = value;
  }
  return {
    nodeId,
    kind: loc.kind === "section" ? "section" : "item",
    sectionType: section.type,
    ...(loc.kind === "section" ? { variant: section.variant, availableVariants: SECTION_VARIANTS[section.type] } : {}),
    text,
    ...(Object.keys(images).length ? { images } : {}),
    ...(Object.keys(facts).length ? { facts } : {}),
    canMoveUp: canMove(content, loc, -1),
    canMoveDown: canMove(content, loc, 1),
    canRemove: canRemove(content, loc),
  };
}

/** Item node ids inside a section (menu: categories and their dishes). */
function childIds(section: Section): string[] {
  if (section.type === "menu") return section.props.categories.flatMap((c) => [c.id, ...c.items.map((i) => i.id)]);
  const key = ITEM_LISTS[section.type];
  return key ? ((section.props as Record<string, unknown>)[key] as { id: string }[]).map((i) => i.id) : [];
}

/**
 * The nodes the AI may change: the selected ones and everything inside them,
 * or the whole site when nothing is selected.
 */
export function briefNodes(content: WebsiteContent, selection: string[]): NodeBrief[] {
  const ids: string[] = [];
  const sections = selection.length
    ? selection
    : content.sections.map((s) => s.id);
  for (const id of sections) {
    ids.push(id);
    const section = content.sections.find((s) => s.id === id);
    if (section) ids.push(...childIds(section));
    else if (selection.length) {
      // A selected menu category brings its dishes.
      const menu = content.sections.find((s) => s.type === "menu") as SectionOf<"menu"> | undefined;
      const category = menu?.props.categories.find((c) => c.id === id);
      if (category) ids.push(...category.items.map((i) => i.id));
    }
  }
  return [...new Set(ids)].map((id) => brief(content, id)).filter((b): b is NodeBrief => b !== null);
}

/** A whole-site request (nothing selected) counts as a major redesign in usage limits. */
export function editOperation(selection: string[]): "edit" | "major_edit" {
  return selection.length === 0 ? "major_edit" : "edit";
}
