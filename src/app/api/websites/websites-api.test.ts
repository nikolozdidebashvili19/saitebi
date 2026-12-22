import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Subscription } from "@/models/subscription";
import { ApiError } from "@/server/api";
import type { SessionUser } from "@/server/access";
import { setupTestDatabase } from "@/test/mongo";

// The session is the only thing faked: handlers, validation and the database are real.
let currentUser: SessionUser | null = null;
vi.mock("@/server/session", () => ({
  requireUser: async () => {
    if (!currentUser) throw new ApiError("unauthorized");
    return currentUser;
  },
}));

const { GET: list, POST: create } = await import("./route");
const { GET: read, PATCH: update, DELETE: remove } = await import("./[id]/route");

setupTestDatabase();

function userWithId(id: string): SessionUser {
  return { id, email: `${id}@x.ge`, name: "x", emailVerified: true, role: "user", status: "active", locale: "ka" };
}
const alice = userWithId(new Types.ObjectId().toString());
const bob = userWithId(new Types.ObjectId().toString());

function json(method: string, body: unknown) {
  return new Request("http://test/api/websites", {
    method,
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
  });
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

async function createAs(user: SessionUser, name = "სალონი ნინო") {
  currentUser = user;
  const res = await create(json("POST", { businessName: name, businessType: "beauty_salon" }));
  expect(res.status).toBe(201);
  return (await res.json()).data as { id: string };
}

beforeEach(() => {
  currentUser = null;
});

describe("/api/websites", () => {
  it("rejects anonymous requests", async () => {
    expect((await list()).status).toBe(401);
    expect((await create(json("POST", { businessName: "x", businessType: "gym" }))).status).toBe(401);
  });

  it("creates a draft and lists only the caller's websites", async () => {
    await createAs(alice);
    await createAs(bob, "Bob's Gym");

    currentUser = alice;
    const body = await (await list()).json();
    expect(body.data).toHaveLength(1);
    expect(body.data[0]).toMatchObject({
      businessName: "სალონი ნინო",
      status: "draft",
      deploymentStatus: "unpublished",
      subscription: null,
      aiUsage: { edit: { used: 0, limit: 40 } },
    });
    expect(body.data[0]).not.toHaveProperty("userId");
  });

  it("validates input with field errors", async () => {
    currentUser = alice;
    const res = await create(json("POST", { businessName: "", businessType: "spaceship" }));
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("validation_failed");
    expect(Object.keys(body.error.details)).toEqual(expect.arrayContaining(["businessName", "businessType"]));
  });
});

describe("/api/websites/[id]", () => {
  it("lets the owner read and update", async () => {
    const { id } = await createAs(alice);
    const res = await update(json("PATCH", { businessName: "New name", language: "en" }), ctx(id));
    expect(res.status).toBe(200);
    expect((await res.json()).data).toMatchObject({ businessName: "New name", language: "en" });
    expect((await (await read(new Request("http://test"), ctx(id))).json()).data.businessName).toBe("New name");
  });

  it("returns 404 for other users' websites on every method", async () => {
    const { id } = await createAs(alice);
    currentUser = bob;
    expect((await read(new Request("http://test"), ctx(id))).status).toBe(404);
    expect((await update(json("PATCH", { businessName: "pwned" }), ctx(id))).status).toBe(404);
    expect((await remove(new Request("http://test"), ctx(id))).status).toBe(404);

    currentUser = alice;
    expect((await (await read(new Request("http://test"), ctx(id))).json()).data.businessName).toBe("სალონი ნინო");
  });

  it("deletes, and refuses while a subscription is live", async () => {
    const { id } = await createAs(alice);
    await Subscription.create({ userId: alice.id, websiteId: id, provider: "test", status: "active", priceMinor: 5000 });

    const blocked = await remove(new Request("http://test"), ctx(id));
    expect(blocked.status).toBe(409);

    await Subscription.updateOne({ websiteId: id }, { status: "canceled", live: false });
    expect((await remove(new Request("http://test"), ctx(id))).status).toBe(204);
    expect((await read(new Request("http://test"), ctx(id))).status).toBe(404);
  });

  it("rejects oversized bodies", async () => {
    const { id } = await createAs(alice);
    const res = await update(json("PATCH", { businessInfo: { fullDescription: "ა".repeat(30_000) } }), ctx(id));
    expect(res.status).toBe(413);
  });
});
