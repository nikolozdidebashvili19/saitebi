import { Types } from "mongoose";
import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HitCounter } from "@/models/hit-counter";
import { ApiError } from "@/server/api";
import type { SessionUser } from "@/server/access";
import { setupTestDatabase } from "@/test/mongo";

let currentUser: SessionUser | null = null;
vi.mock("@/server/session", () => ({
  requireUser: async () => {
    if (!currentUser) throw new ApiError("unauthorized");
    return currentUser;
  },
}));
vi.mock("@/server/storage", () => ({
  getStorage: () => ({ put: async () => {}, delete: async () => {}, publicUrl: (k: string) => `https://media.test/${k}` }),
}));

const { GET, POST } = await import("./route");
const { createWebsite } = await import("@/server/websites");

setupTestDatabase();

const owner: SessionUser = {
  id: new Types.ObjectId().toString(),
  email: "o@x.ge",
  name: "o",
  emailVerified: true,
  role: "user",
  status: "active",
  locale: "ka",
};

async function multipart(fields: Record<string, Blob | string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  // Build a real multipart body so content-length is present, as from a browser.
  const req = new Request("http://test", { method: "POST", body: form });
  const body = await req.arrayBuffer();
  return new Request("http://test", {
    method: "POST",
    body,
    headers: { "content-type": req.headers.get("content-type")!, "content-length": String(body.byteLength) },
  });
}

let siteId: string;
const ctx = () => ({ params: Promise.resolve({ id: siteId }) });

beforeEach(async () => {
  currentUser = owner;
  siteId = String((await createWebsite(owner.id, { businessName: "x", businessType: "cafe", language: "ka" }))._id);
});

describe("/api/websites/[id]/media", () => {
  it("limits uploads per minute", async () => {
    const window = Math.floor(Date.now() / 60_000);
    // This minute and the next, in case the test crosses over.
    for (const w of [window, window + 1]) await HitCounter.create({ _id: `upload:${owner.id}:${w}`, count: 60, expiresAt: new Date(Date.now() + 120_000) });
    const png = await sharp({ create: { width: 100, height: 100, channels: 3, background: "red" } }).png().toBuffer();
    const res = await POST(await multipart({ role: "gallery", file: new File([new Uint8Array(png)], "a.png") }), ctx());
    expect(res.status).toBe(429);
  });

  it("requires a signed-in user", async () => {
    currentUser = null;
    expect((await GET(new Request("http://test"), ctx())).status).toBe(401);
  });

  it("uploads a photo sent as multipart form data", async () => {
    const jpeg = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#888" } }).jpeg().toBuffer();
    const res = await POST(await multipart({ role: "interior", file: new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }) }), ctx());
    expect(res.status).toBe(201);
    expect((await res.json()).data).toMatchObject({ role: "interior", width: 800, height: 600 });
  });

  it("rejects a missing file or role", async () => {
    expect((await POST(await multipart({ role: "interior" }), ctx())).status).toBe(422);
    const noRole = await multipart({ file: new Blob(["x"]) });
    expect((await POST(noRole, ctx())).status).toBe(422);
  });

  it("rejects oversized bodies from the header, before reading them", async () => {
    const req = new Request("http://test", {
      method: "POST",
      body: "x",
      headers: { "content-type": "multipart/form-data; boundary=x", "content-length": String(50 * 1024 * 1024) },
    });
    expect((await POST(req, ctx())).status).toBe(413);
  });
});
