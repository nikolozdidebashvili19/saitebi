import { describe, expect, it } from "vitest";
import { en } from "./messages/en";
import { ka } from "./messages/ka";

function keyPaths(tree: object, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string"
      ? [`${prefix}${key}`]
      : keyPaths(value as object, `${prefix}${key}.`),
  );
}

describe("translations", () => {
  it("ka and en define exactly the same keys", () => {
    expect(keyPaths(ka).sort()).toEqual(keyPaths(en).sort());
  });

  it("has no empty strings", () => {
    for (const tree of [ka, en]) {
      for (const path of keyPaths(tree)) {
        const value = path
          .split(".")
          .reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], tree);
        expect(value, path).not.toBe("");
      }
    }
  });
});
