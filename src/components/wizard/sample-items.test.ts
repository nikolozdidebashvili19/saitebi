import { describe, expect, it } from "vitest";
import { EMPTY_DETAILS } from "@/lib/validation/details";
import { sampleItems, typedItems, withoutItem } from "./sample-items";

const menu = [
  { id: "a", name: "ხინკალი", price: 2.5 },
  { id: "b", name: "ლობიო" },
];

describe("items for the website sketch", () => {
  it("shows the first list with items, only when its section is chosen", () => {
    expect(sampleItems({ menu }, 1)).toEqual({ section: "menu", items: [menu[0]] });
    expect(sampleItems({ menu }, 3, ["about"])).toBeNull();
    expect(sampleItems({ menu: [] }, 3)).toBeNull();
  });

  it("reads named items as typed and skips the unnamed and unreadable prices", () => {
    const form = new FormData();
    for (const [id, name, price] of [["a", " ხინკალი ", "2,5"], ["b", "", "9"], ["c", "ჩაი", "abc"]]) {
      form.append("menu", id);
      form.append(`menu.${id}.name`, name);
      form.append(`menu.${id}.price`, price);
    }
    expect(typedItems(form)).toEqual({ menu: [{ id: "a", name: "ხინკალი", price: 2.5 }, { id: "c", name: "ჩაი" }] });
  });

  it("removes an item from saved details, which also hold things that are not lists", () => {
    expect(withoutItem({ ...EMPTY_DETAILS, menu: menu.map((m) => ({ ...m, category: "x" })) }, "a").menu).toMatchObject([{ id: "b" }]);
  });
});
