import type { Messages } from "@/i18n/types";
import type { BusinessDetails, DetailListKey } from "@/lib/validation/details";
import type { DetailForm } from "@/lib/wizard";

type FieldLabel = keyof Omit<Messages["wizard"]["details"]["fields"], "periods">;

export type FieldKind =
  | "text"
  | "textarea"
  | "price"
  | "number"
  | "checkbox"
  | "period"
  | "day"
  | "time"
  | "date"
  | "lines"
  | "rating"
  | "photo";

export interface FieldDef {
  /** Property name in the stored item. */
  name: string;
  label: FieldLabel;
  kind: FieldKind;
  required?: boolean;
  max?: number;
  /** Columns taken in the item's three-column grid; one by default. */
  span?: 2 | 3;
}

/** Shown beside the other fields. */
const PHOTO: FieldDef = { name: "photoMediaId", label: "photo", kind: "photo" };

/** Form fields of each repeatable detail list; mirrors `businessDetailsSchema`. */
export const LIST_FIELDS: Record<DetailListKey, FieldDef[]> = {
  services: [
    { name: "name", label: "name", kind: "text", required: true, max: 120, span: 2 },
    { name: "price", label: "price", kind: "price" },
    { name: "description", label: "description", kind: "textarea", max: 400, span: 3 },
    { name: "durationMinutes", label: "duration", kind: "number" },
    { name: "priceFrom", label: "priceFrom", kind: "checkbox", span: 2 },
    PHOTO,
  ],
  products: [
    { name: "name", label: "name", kind: "text", required: true, max: 120, span: 2 },
    { name: "price", label: "price", kind: "price" },
    { name: "description", label: "description", kind: "textarea", max: 400, span: 3 },
    PHOTO,
  ],
  menu: [
    { name: "name", label: "name", kind: "text", required: true, max: 120, span: 2 },
    { name: "price", label: "price", kind: "price" },
    { name: "description", label: "description", kind: "textarea", max: 400, span: 3 },
    { name: "category", label: "category", kind: "text", required: true, max: 80, span: 2 },
    PHOTO,
  ],
  memberships: [
    { name: "name", label: "name", kind: "text", required: true, max: 80 },
    { name: "price", label: "price", kind: "price", required: true },
    { name: "period", label: "period", kind: "period", required: true },
    { name: "features", label: "included", kind: "lines", span: 3 },
  ],
  schedule: [
    { name: "name", label: "className", kind: "text", required: true, max: 80, span: 2 },
    { name: "instructor", label: "instructor", kind: "text", max: 80 },
    { name: "day", label: "day", kind: "day", required: true },
    { name: "start", label: "start", kind: "time", required: true },
    { name: "end", label: "end", kind: "time", required: true },
  ],
  team: [
    { name: "name", label: "personName", kind: "text", required: true, max: 80, span: 2 },
    { name: "role", label: "role", kind: "text", max: 80 },
    { name: "bio", label: "bio", kind: "textarea", required: true, max: 400, span: 3 },
    PHOTO,
  ],
  offers: [
    { name: "title", label: "title", kind: "text", required: true, max: 120, span: 2 },
    { name: "price", label: "price", kind: "price" },
    { name: "description", label: "description", kind: "textarea", max: 400, span: 3 },
    { name: "validUntil", label: "validUntil", kind: "date", span: 2 },
  ],
  reviews: [
    { name: "author", label: "author", kind: "text", required: true, max: 80, span: 2 },
    { name: "rating", label: "rating", kind: "rating" },
    { name: "text", label: "text", kind: "textarea", required: true, max: 400, span: 3 },
  ],
  faq: [
    { name: "question", label: "question", kind: "text", required: true, max: 200, span: 3 },
    { name: "answer", label: "answer", kind: "textarea", required: true, max: 1000, span: 3 },
  ],
};

/** Converts a submitted form value to what the API expects for the field kind. */
export function readField(form: FormData, key: string, kind: FieldKind): unknown {
  const raw = form.get(key);
  const text = typeof raw === "string" ? raw.trim() : "";
  switch (kind) {
    case "checkbox":
      return raw !== null;
    case "price":
    case "number":
    case "rating": {
      if (text === "") return "";
      const n = Number(text.replace(",", "."));
      // Send unparseable input as-is so the server reports it instead of dropping it.
      return Number.isFinite(n) ? n : text;
    }
    case "day":
      return Number(text);
    case "lines":
      return text.split("\n").map((l) => l.trim()).filter(Boolean);
    default:
      return text;
  }
}

/** The submitted details; lists that are not in use on the page keep what was saved. */
export function readDetails(form: FormData, forms: readonly DetailForm[], saved: BusinessDetails): Record<string, unknown> {
  const details: Record<string, unknown> = { ...saved };
  for (const list of forms) {
    if (list === "booking") {
      details.booking = { instructions: String(form.get("booking.instructions") ?? "").trim() };
      continue;
    }
    // Every item on the page submits its id under the list's name, in display order.
    details[list] = form.getAll(list).map((id) => {
      const item: Record<string, unknown> = { id };
      for (const field of LIST_FIELDS[list]) item[field.name] = readField(form, `${list}.${String(id)}.${field.name}`, field.kind);
      return item;
    });
  }
  return details;
}

/** Value to pre-fill an input with from a stored item. */
export function displayValue(item: Record<string, unknown> | undefined, field: FieldDef): string {
  const value = item?.[field.name];
  if (value === undefined || value === null) return field.kind === "day" ? "0" : "";
  if (Array.isArray(value)) return value.join("\n");
  return String(value);
}

export function newItemId(): string {
  return `i${crypto.randomUUID().replace(/-/g, "").slice(0, 15)}`;
}
