import { describe, expect, it } from "vitest";
import { formatPrice } from "./format-price";

describe("formatPrice", () => {
  it("drops empty decimals and keeps real ones", () => {
    expect(formatPrice(5000, "GEL", "ka")).toBe("50\u00a0₾");
    expect(formatPrice(0, "GEL", "en")).toBe("0\u00a0₾");
    expect(formatPrice(4950, "GEL", "en")).toBe("49.50\u00a0₾");
  });

  it("writes decimals and thousands the same way on the server and in every browser", () => {
    expect(formatPrice(1250, "GEL", "ka")).toBe("12.50\u00a0₾");
    expect(formatPrice(125000, "GEL", "ka")).toBe("1\u00a0250\u00a0₾");
    expect(formatPrice(125000, "GEL", "en")).toBe("1,250\u00a0₾");
  });

  it("shows the code of other currencies", () => {
    expect(formatPrice(2000, "USD", "en")).toBe("20\u00a0USD");
  });
});
