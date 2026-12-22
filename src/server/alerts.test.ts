import { afterEach, describe, expect, it, vi } from "vitest";
import type { Mailer } from "@/server/email/mailer";
import { setupTestDatabase } from "@/test/mongo";

vi.mock("@/lib/env", () => ({ getServerEnv: () => ({ ALERT_EMAIL: "ops@example.test" }) }));
let databaseUp = true;
vi.mock("@/server/db", () => ({
  connectDb: async () => {
    if (!databaseUp) throw new Error("database is down");
  },
}));

setupTestDatabase();

const send = vi.fn<Mailer["send"]>(async () => {});
/** A fresh copy of the module behaves like another server. */
async function newServer() {
  vi.resetModules();
  const { alertOperator } = await import("./alerts");
  return (key: string, error?: unknown) => alertOperator(key, `Problem ${key}`, error, { send });
}

afterEach(() => {
  databaseUp = true;
  send.mockReset();
});

describe("operator alerts", () => {
  it("emails once an hour per problem, across servers", async () => {
    const [a, b] = [await newServer(), await newServer()];
    await a("x", new Error("<b>broke</b>"));
    await a("x");
    await b("x");
    await b("y");
    expect(send.mock.calls.map(([m]) => m.subject)).toEqual(["[Saiti] Problem x", "[Saiti] Problem y"]);
    expect(send.mock.calls[0][0]).toMatchObject({ to: "ops@example.test", text: expect.stringContaining("<b>broke</b>") });
    expect(send.mock.calls[0][0].html).not.toContain("<b>");
  });

  it("still reports when the database is down, and never throws", async () => {
    databaseUp = false;
    const alert = await newServer();
    await alert("db");
    expect(send).toHaveBeenCalledTimes(1);
    send.mockRejectedValueOnce(new Error("mail is down"));
    await expect(alert("mail")).resolves.toBeUndefined();
  });
});
