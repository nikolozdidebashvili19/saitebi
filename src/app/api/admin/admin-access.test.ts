import { describe, expect, it, vi } from "vitest";

// Only the sign-in itself is faked; the guards, routes and pages are the real ones.
let account: { role: string; status: string } | null = null;
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/server/db", () => ({ connectDb: async () => undefined }));
vi.mock("@/server/auth", () => ({
  getAuth: () => ({
    api: { getSession: async () => account && { user: { id: "0".repeat(24), email: "a@x.ge", name: "a", emailVerified: true, locale: "ka", ...account } } },
  }),
}));

type Handler = (request: Request, context: unknown) => Promise<Response>;
const routes = import.meta.glob<Record<string, Handler>>("./**/route.ts");
const pages = import.meta.glob<{ default: (props: unknown) => Promise<unknown> }>("../../admin/**/page.tsx");
const props = { params: Promise.resolve({ id: "1".repeat(24) }), searchParams: Promise.resolve({}) };

async function statuses(): Promise<number[]> {
  const found: number[] = [];
  for (const load of Object.values(routes)) {
    for (const [method, handler] of Object.entries(await load())) {
      if (!/^(GET|POST|PUT|PATCH|DELETE)$/.test(method)) continue;
      found.push((await handler(new Request("http://test", { method, ...(method !== "GET" && { body: "{}" }) }), props)).status);
    }
  }
  return found;
}

describe("admin area", () => {
  it("finds the routes and pages", () => {
    expect(Object.keys(routes)).toHaveLength(4);
    expect(Object.keys(pages)).toHaveLength(9);
  });

  it("refuses every API route to signed-out visitors, users and suspended admins", async () => {
    account = null;
    expect(new Set(await statuses())).toEqual(new Set([401]));
    account = { role: "user", status: "active" };
    expect(new Set(await statuses())).toEqual(new Set([403]));
    account = { role: "admin", status: "suspended" };
    expect(new Set(await statuses())).toEqual(new Set([403]));
  });

  it("hides every page from users, and sends signed-out visitors to the login", async () => {
    for (const load of Object.values(pages)) {
      const { default: Page } = await load();
      account = { role: "user", status: "active" };
      await expect(Page(props)).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
      account = null;
      await expect(Page(props)).rejects.toMatchObject({ digest: expect.stringContaining("/login?next=%2Fadmin") });
    }
  }, 60_000);
});
