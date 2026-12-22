import type { SectionType } from "./content-schema";

/** How a field is edited in the editor's side panel. */
export type EditorFieldKind =
  | "text" // localized, one line
  | "textarea" // localized, multi-line
  | "plain" // a plain string (e.g. a reviewer's name)
  | "price" // optional price
  | "required_price"
  | "minutes"
  | "image" // one uploaded image, or none
  | "images" // gallery images
  | "action" // button label (target is managed by the site)
  | "nav_links"
  | "period"
  | "day"
  | "time"
  | "date"
  | "rating"
  | "lines" // localized list, one per line
  | "contact_show"
  | "checkbox";

export interface EditorField {
  /** Property name inside the section's `props` or on the list item. */
  key: string;
  kind: EditorFieldKind;
  /** Label key in `t.editor.fields`, or the label text itself when it is not a key. */
  label: string;
  /** May be removed entirely (optional in the content schema). */
  optional?: boolean;
}

const heading: EditorField = { key: "heading", kind: "text", label: "heading" };
const intro: EditorField = { key: "intro", kind: "textarea", label: "intro", optional: true };

export const SECTION_FIELDS: Record<SectionType, EditorField[]> = {
  navigation: [
    { key: "logo", kind: "image", label: "logo" },
    { key: "links", kind: "nav_links", label: "navLinks" },
    { key: "cta", kind: "action", label: "navButton" },
  ],
  hero: [
    { key: "eyebrow", kind: "text", label: "eyebrow", optional: true },
    heading,
    { key: "subheading", kind: "textarea", label: "subheading", optional: true },
    { key: "image", kind: "image", label: "image" },
    { key: "primaryAction", kind: "action", label: "primaryButton" },
    { key: "secondaryAction", kind: "action", label: "secondaryButton" },
  ],
  about: [heading, { key: "body", kind: "textarea", label: "body" }, { key: "image", kind: "image", label: "image" }],
  services: [heading, intro],
  products: [heading, intro],
  offers: [heading],
  gallery: [{ key: "heading", kind: "text", label: "heading", optional: true }, { key: "images", kind: "images", label: "images" }],
  team: [heading, intro],
  reviews: [heading],
  faq: [heading],
  menu: [heading, intro],
  memberships: [heading, intro],
  schedule: [heading],
  booking: [heading, intro, { key: "instructions", kind: "textarea", label: "instructions", optional: true }],
  contact: [heading, intro, { key: "show", kind: "contact_show", label: "contactShow" }],
  map: [{ key: "heading", kind: "text", label: "heading", optional: true }],
  footer: [{ key: "tagline", kind: "textarea", label: "tagline", optional: true }],
};

/** Fields of the items in each section's list. Menu categories hold dishes (MENU_ITEM_FIELDS). */
export const ITEM_FIELDS: Partial<Record<SectionType, EditorField[]>> = {
  services: [
    { key: "name", kind: "text", label: "name" },
    { key: "description", kind: "textarea", label: "description", optional: true },
    { key: "price", kind: "price", label: "price", optional: true },
    { key: "durationMinutes", kind: "minutes", label: "duration", optional: true },
    { key: "image", kind: "image", label: "image", optional: true },
  ],
  products: [
    { key: "name", kind: "text", label: "name" },
    { key: "description", kind: "textarea", label: "description", optional: true },
    { key: "price", kind: "price", label: "price", optional: true },
    { key: "image", kind: "image", label: "image", optional: true },
  ],
  offers: [
    { key: "title", kind: "text", label: "title" },
    { key: "description", kind: "textarea", label: "description", optional: true },
    { key: "price", kind: "price", label: "price", optional: true },
    { key: "validUntil", kind: "date", label: "validUntil", optional: true },
  ],
  team: [
    { key: "name", kind: "text", label: "name" },
    { key: "role", kind: "text", label: "role", optional: true },
    { key: "bio", kind: "textarea", label: "bio" },
    { key: "photo", kind: "image", label: "photo" },
  ],
  reviews: [
    { key: "author", kind: "plain", label: "author" },
    { key: "text", kind: "textarea", label: "text" },
    { key: "rating", kind: "rating", label: "rating", optional: true },
  ],
  faq: [
    { key: "question", kind: "text", label: "question" },
    { key: "answer", kind: "textarea", label: "answer" },
  ],
  menu: [{ key: "name", kind: "text", label: "categoryName" }],
  memberships: [
    { key: "name", kind: "text", label: "name" },
    { key: "price", kind: "required_price", label: "price" },
    { key: "period", kind: "period", label: "period" },
    { key: "features", kind: "lines", label: "included" },
    { key: "highlighted", kind: "checkbox", label: "highlighted" },
  ],
  schedule: [
    { key: "day", kind: "day", label: "day" },
    { key: "start", kind: "time", label: "start" },
    { key: "end", kind: "time", label: "end" },
    { key: "name", kind: "text", label: "className" },
    { key: "instructor", kind: "plain", label: "instructor", optional: true },
  ],
};

export const MENU_ITEM_FIELDS: EditorField[] = [
  { key: "name", kind: "text", label: "name" },
  { key: "description", kind: "textarea", label: "description", optional: true },
  { key: "price", kind: "price", label: "price", optional: true },
  { key: "image", kind: "image", label: "image", optional: true },
];

/** Which item field is shown as the item's title in lists. */
export const ITEM_TITLE_FIELD: Partial<Record<SectionType, string>> = {
  services: "name",
  products: "name",
  offers: "title",
  team: "name",
  reviews: "author",
  faq: "question",
  menu: "name",
  memberships: "name",
  schedule: "name",
};
