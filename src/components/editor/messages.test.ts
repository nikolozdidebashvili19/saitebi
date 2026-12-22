import { describe, expect, it } from "vitest";
import { nodesInBox, outlineOf } from "./messages";

const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
// A services section with three items stacked inside it.
const nodes = [
  { id: "services", rect: rect(0, 0, 1000, 600), parentIds: [] },
  { id: "s1", rect: rect(100, 100, 900, 200), parentIds: ["services"] },
  { id: "s2", rect: rect(100, 250, 900, 350), parentIds: ["services"] },
  { id: "s3", rect: rect(100, 400, 900, 500), parentIds: ["services"] },
];

describe("outlineOf", () => {
  const box = { left: 0, top: 0, right: 100, bottom: 50 };

  it("keeps a line drawn around something", () => {
    const loop = [{ x: 0, y: 25 }, { x: 50, y: 0 }, { x: 100, y: 25 }, { x: 50, y: 50 }];
    expect(outlineOf(loop, box)).toBe(loop);
  });

  it("turns a straight drag into a box", () => {
    expect(outlineOf([{ x: 0, y: 0 }, { x: 50, y: 25 }, { x: 100, y: 50 }], box)).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 50 },
      { x: 0, y: 50 },
    ]);
  });
});

describe("nodesInBox", () => {
  it("selects the items mostly inside the box", () => {
    expect(nodesInBox(rect(80, 80, 920, 360), nodes)).toEqual(["s1", "s2"]);
  });

  it("selects the section rather than its items when the box covers it", () => {
    expect(nodesInBox(rect(-10, -10, 1010, 610), nodes)).toEqual(["services"]);
  });

  it("falls back to the smallest part containing a small box", () => {
    expect(nodesInBox(rect(200, 120, 400, 180), nodes)).toEqual(["s1"]);
    expect(nodesInBox(rect(10, 520, 300, 590), nodes)).toEqual(["services"]);
  });

  it("ignores accidental tiny drags", () => {
    expect(nodesInBox(rect(10, 10, 14, 14), nodes)).toEqual([]);
  });
});
