import type { SectionType } from "@/lib/site/content-schema";
import { parsePrice } from "./steps/detail-fields";

const PRICED_LISTS = ["menu", "services", "products", "memberships"] as const;
type PricedList = (typeof PRICED_LISTS)[number];

interface PricedItem {
  id: string;
  name: string;
  price?: number;
}

export type PricedItems = Partial<Record<PricedList, PricedItem[]>>;

export interface SampleItems {
  section: PricedList;
  items: PricedItem[];
}

/** A few of the owner's own dishes, services or products for a preview; null when none are entered. */
export function sampleItems(lists: PricedItems, count: number, sections?: readonly SectionType[]): SampleItems | null {
  const section = PRICED_LISTS.find((list) => lists[list]?.length && (!sections || sections.includes(list)));
  return section ? { section, items: lists[section]!.slice(0, count) } : null;
}

export function withoutItem(lists: PricedItems, id: string): PricedItems {
  const rest: PricedItems = {};
  for (const list of PRICED_LISTS) rest[list] = lists[list]?.filter((item) => item.id !== id);
  return rest;
}

/** The named items in the lists on the page, as typed so far. Lists that are switched off are left out. */
export function typedItems(form: FormData): PricedItems {
  const lists: PricedItems = {};
  for (const list of PRICED_LISTS) {
    if (!form.has(list)) continue;
    lists[list] = form.getAll(list).flatMap((id) => {
      const text = (field: string) => String(form.get(`${list}.${String(id)}.${field}`) ?? "").trim();
      const price = parsePrice(text("price"));
      return text("name") ? [{ id: String(id), name: text("name"), ...(text("price") && price >= 0 && { price }) }] : [];
    });
  }
  return lists;
}
