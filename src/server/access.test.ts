import { describe, expect, it } from "vitest";
import { assertActiveUser, assertAdmin, assertEmailVerified, type SessionUser } from "./access";

const user: SessionUser = {
  id: "u1",
  email: "a@example.ge",
  name: "A",
  emailVerified: true,
  role: "user",
  status: "active",
  locale: "ka",
};

describe("access guards", () => {
  it("rejects anonymous requests with 401", () => {
    expect(() => assertActiveUser(null)).toThrow(expect.objectContaining({ status: 401 }));
    expect(() => assertAdmin(null)).toThrow(expect.objectContaining({ status: 401 }));
  });

  it("rejects suspended users with 403", () => {
    expect(() => assertActiveUser({ ...user, status: "suspended" })).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });

  it("rejects non-admins from admin routes with 403", () => {
    expect(() => assertAdmin(user)).toThrow(expect.objectContaining({ status: 403 }));
    expect(assertAdmin({ ...user, role: "admin" }).role).toBe("admin");
  });

  it("rejects suspended admins", () => {
    expect(() => assertAdmin({ ...user, role: "admin", status: "suspended" })).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });

  it("requires a verified email where needed", () => {
    expect(() => assertEmailVerified({ ...user, emailVerified: false })).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });
});
