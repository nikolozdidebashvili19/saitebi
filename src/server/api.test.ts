import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, jsonOk, parseJson, route } from "./api";

const schema = z.object({ name: z.string().min(1) });

function post(body: string) {
  return new Request("http://test/api", {
    method: "POST",
    body,
    headers: { "content-type": "application/json" },
  });
}

describe("parseJson", () => {
  it("returns validated data", async () => {
    await expect(parseJson(post('{"name":"სალონი"}'), schema)).resolves.toEqual({
      name: "სალონი",
    });
  });

  it("rejects malformed JSON", async () => {
    await expect(parseJson(post("{oops"), schema)).rejects.toMatchObject({ code: "bad_request" });
  });

  it("rejects invalid shape with field errors", async () => {
    await expect(parseJson(post('{"name":""}'), schema)).rejects.toMatchObject({
      code: "validation_failed",
      details: { name: expect.any(Array) },
    });
  });

  it("rejects oversized bodies, counting bytes not characters", async () => {
    // Georgian letters are 3 bytes each in UTF-8.
    const body = JSON.stringify({ name: "ა".repeat(40) });
    await expect(parseJson(post(body), schema, 100)).rejects.toMatchObject({
      code: "payload_too_large",
    });
  });
});

describe("route", () => {
  it("passes through successful responses", async () => {
    const res = await route(async () => jsonOk({ ok: true }))();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { ok: true } });
  });

  it("maps ApiError to its status and code", async () => {
    const res = await route(async () => {
      throw new ApiError("forbidden");
    })();
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: { code: "forbidden" } });
  });

  it("hides unknown errors behind a generic 500", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await route(async () => {
      throw new Error("db password is hunter2");
    })();
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("hunter2");
    log.mockRestore();
  });
});
