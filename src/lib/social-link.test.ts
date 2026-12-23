import { expect, it } from "vitest";
import { businessInfoSchema } from "@/lib/validation/website";
import { socialUrl } from "./social-link";

it("makes a full link from whatever the owner types", () => {
  expect(socialUrl("instagram", "@my.salon")).toBe("https://instagram.com/my.salon");
  expect(socialUrl("tiktok", "mysalon")).toBe("https://www.tiktok.com/@mysalon");
  expect(socialUrl("facebook", "facebook.com/mysalon")).toBe("https://facebook.com/mysalon");
  expect(socialUrl("website", "mysalon.ge")).toBe("https://mysalon.ge");
  expect(socialUrl("instagram", " https://instagram.com/x ")).toBe("https://instagram.com/x");
  expect(socialUrl("website", "")).toBe("");
});

it("leaves something that cannot be a link for the server to refuse", () => {
  const url = socialUrl("facebook", "my salon");
  expect(businessInfoSchema.safeParse({ socialLinks: [{ platform: "facebook", url }] }).success).toBe(false);
});
