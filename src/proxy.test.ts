import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { subdomainSchema, suggestSubdomain, tenantFromHost } from "@/lib/site-host";
import { proxy } from "./proxy";

/** Where the proxy sends a request: the internal path, a redirect, a status, or "app" for passing it through. */
function send(host: string, path: string): string {
  const res = proxy(new NextRequest(`http://${host}${path}`, { headers: { host } }));
  const target = res.headers.get("x-middleware-rewrite") ?? res.headers.get("location");
  if (target) {
    const url = new URL(target);
    return url.pathname + url.search;
  }
  return res.headers.get("x-middleware-next") ? "app" : String(res.status);
}

describe("proxy", () => {
  const app = "localhost:3000";
  const site = "salon.localhost:3000";

  it("serves a published site at its own address", () => {
    expect(send(site, "/")).toBe("/published/salon/default");
    expect(send(site, "/en")).toBe("/published/salon/en");
    expect(send(site, "/robots.txt")).toBe("/published/salon/robots");
    expect(send(site, "/sitemap.xml")).toBe("/published/salon/sitemap");
  });

  it("exposes nothing of the app at a site address, except the form endpoints", () => {
    for (const path of ["/dashboard", "/login", "/admin", "/api/websites", "/api/auth/session", "/published/other/default"]) {
      expect(send(site, path)).toBe("/published/salon/missing");
    }
    expect(send(site, "/api/sites/65a1b2c3d4e5f60718293a4a/messages")).toBe("app");
    expect(send(site, "/api/sites/65a1b2c3d4e5f60718293a4a/bookings?service=s1")).toBe("app");
    expect(send(site, "/api/websites/65a1b2c3d4e5f60718293a4a/bookings")).toBe("/published/salon/missing");
  });

  it("keeps the app at the root address, with login for protected pages", () => {
    expect(send(app, "/")).toBe("app");
    expect(send(app, "/api/websites")).toBe("app");
    expect(send(app, "/dashboard?x=1")).toBe("/login?next=%2Fdashboard%3Fx%3D1");
    expect(send(app, "/published/salon/default")).toBe("404");
  });

  it("gives every page a content policy with a new code each time, also to the page itself", () => {
    const policy = (host: string, path: string) => {
      const res = proxy(new NextRequest(`http://${host}${path}`, { headers: { host } }));
      // The framework reads the code from the request to put it on its scripts.
      expect(res.headers.get("x-middleware-request-content-security-policy")).toBe(res.headers.get("content-security-policy"));
      return res.headers.get("content-security-policy") ?? "";
    };
    for (const [host, path] of [[app, "/"], [app, "/login"], [site, "/"]]) {
      expect(policy(host, path)).toMatch(/script-src 'self' 'nonce-[\w+/=]{20,}' 'strict-dynamic';/);
      expect(policy(host, path)).not.toBe(policy(host, path));
    }
  });

  it("refuses changes requested by other websites", () => {
    const status = (host: string, path: string, method: string, origin?: string) =>
      proxy(new NextRequest(`http://${host}${path}`, { method, headers: { host, ...(origin && { origin }) } })).status;
    const form = "/api/sites/65a1b2c3d4e5f60718293a4a/messages";
    expect(status(app, "/api/websites", "POST", `http://${app}`)).toBe(200);
    expect(status(site, form, "POST", `http://${site}`)).toBe(200);
    // Payment webhooks come from a server and name no origin.
    expect(status(app, "/api/webhooks/dodo", "POST")).toBe(200);
    expect(status(app, "/api/websites", "GET", "https://evil.example")).toBe(200);
    // Customers' websites share the root domain, so cookies alone would not stop them.
    for (const origin of ["https://evil.example", `http://${site}`, "null"]) expect(status(app, "/api/websites", "POST", origin)).toBe(403);
    expect(status(site, form, "POST", "https://evil.example")).toBe(403);
  });
});

describe("addresses", () => {
  it("recognises tenants only under the root domain", () => {
    const tenant = (host: string) => tenantFromHost(host, "saiti.ge", "app.saiti.ge");
    expect(tenant("salon.saiti.ge")).toBe("salon");
    expect(tenant("SALON.saiti.ge.")).toBe("salon");
    for (const host of ["saiti.ge", "www.saiti.ge", "app.saiti.ge", "evil-saiti.ge", "saiti.ge.evil.com", "x.vercel.app"]) {
      expect(tenant(host)).toBeNull();
    }
  });

  it("accepts plain names and refuses the rest", () => {
    expect(subdomainSchema.parse(" Salon-Nino2 ")).toBe("salon-nino2");
    const code = (s: string) => subdomainSchema.safeParse(s).error?.issues[0].message;
    expect(code("ab")).toBe("too_short");
    expect(code("a".repeat(41))).toBe("too_long");
    for (const bad of ["-salon", "salon-", "sa--lon", "sa.lon", "სალონი", "sa lon"]) expect(code(bad)).toBe("invalid_characters");
    for (const reserved of ["www", "admin", "api", "login"]) expect(code(reserved)).toBe("reserved");
  });

  it("suggests a valid address from any business name", () => {
    expect(suggestSubdomain("სალონი ნინო")).toBe("saloni-nino");
    expect(suggestSubdomain("Café Déjà Vu & Co.")).toBe("cafe-deja-vu-co");
    for (const name of ["Admin", "!!!", "ა", "ძალიან გრძელი ბიზნესის სახელი რომელიც არ მთავრდება"]) {
      expect(subdomainSchema.safeParse(suggestSubdomain(name)).success).toBe(true);
    }
  });
});
