import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getServerEnv, requireEnv } from "./env";

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllEnvs());

const load = async (): Promise<{ getServerEnv: typeof getServerEnv; requireEnv: typeof requireEnv }> => import("./env");

it("treats lines left blank in the settings file as not set", async () => {
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("CRON_SECRET", "");
  vi.stubEnv("PLATFORM_ROOT_DOMAIN", "");
  const env = await load();
  expect(env.getServerEnv()).toMatchObject({ PLATFORM_ROOT_DOMAIN: "localhost:3000" });
  expect(env.getServerEnv().RESEND_API_KEY).toBeUndefined();
  expect(() => env.requireEnv("RESEND_API_KEY")).toThrow("RESEND_API_KEY");
});

it("still refuses wrong values", async () => {
  vi.stubEnv("CRON_SECRET", "short");
  const env = await load();
  expect(() => env.getServerEnv()).toThrow();
});
