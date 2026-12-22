import "server-only";
import type { Model } from "mongoose";

const PAGE_SIZE = 25;
const MAX_SEARCH = 100;

export interface PageInfo {
  page: number;
  pages: number;
  total: number;
}
export interface Page<T> extends PageInfo {
  rows: T[];
}

/** One page of a collection, newest first. A page past the end shows the last one. */
export async function pageOf<T>(model: Model<T>, filter: Record<string, unknown>, requested: number) {
  const total = await model.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, requested), pages);
  const docs = await model
    .find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .lean();
  const info: PageInfo = { page, pages, total };
  return { docs, info };
}

/** Case-insensitive "contains" for text an admin typed; special characters are taken literally. */
export function contains(text: string) {
  return { $regex: text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
}

type SearchParams = Record<string, string | string[] | undefined>;
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

export interface ListParams<F extends string> {
  q: string;
  filter: F;
  page: number;
}

/** Search text, filter and page number from a page's address; anything unknown becomes the default. */
export function listParams<F extends string>(params: SearchParams, filters: readonly [F, ...F[]]): ListParams<F> {
  const page = Number(one(params.page));
  return {
    q: one(params.q).trim().slice(0, MAX_SEARCH),
    filter: filters.find((f) => f === one(params.filter)) ?? filters[0],
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}
