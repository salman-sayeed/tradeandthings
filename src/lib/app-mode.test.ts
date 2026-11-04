import { test } from "node:test";
import assert from "node:assert/strict";
import { ADMIN_REDIRECT_SOURCE, adminUrl, appMode, isAdminPath, routeFor } from "./app-mode.ts";

const ADMIN = "sysadmin.tradeandthings.com";

test("APP_MODE: only shop or admin count; anything else is development", () => {
  assert.equal(appMode("shop"), "shop");
  assert.equal(appMode("admin"), "admin");
  assert.equal(appMode(undefined), null);
  assert.equal(appMode("Shop"), null);
});

test("admin paths", () => {
  for (const p of ["/admin", "/admin/orders", "/api/cron/expire-unpaid", "/admin-sw.js", "/admin.webmanifest"]) assert.ok(isAdminPath(p), p);
  for (const p of ["/", "/administrator", "/api/cart", "/men/shirts"]) assert.ok(!isAdminPath(p), p);
});

test("shop refuses admin paths; admin serves them on ADMIN_HOST only; development passes", () => {
  assert.equal(routeFor("shop", ADMIN, "tradeandthings.com", "/admin/login"), "not_found");
  assert.equal(routeFor("shop", ADMIN, "tradeandthings.com", "/api/cron/expire-unpaid"), "not_found");
  assert.equal(routeFor("admin", ADMIN, ADMIN, "/admin/login"), "pass");
  assert.equal(routeFor("admin", ADMIN, "SysAdmin.TradeAndThings.com", "/admin"), "pass");
  assert.equal(routeFor("admin", ADMIN, "tradeandthings.com", "/admin/login"), "not_found");
  assert.equal(routeFor("admin", ADMIN, "tt-admin.vercel.app", "/admin"), "not_found");
  assert.equal(routeFor("admin", ADMIN, "tt-admin.vercel.app", "/api/cron/expire-unpaid"), "pass");
  assert.equal(routeFor(null, undefined, "localhost", "/admin/login"), "pass");
});

test("admin project redirects every non-admin path to /admin", () => {
  // Next.js matches `source` with path-to-regexp; the parameter's pattern is a plain RegExp.
  const pattern = new RegExp(`^/${ADMIN_REDIRECT_SOURCE.slice("/:path(".length, -1)}$`);
  for (const p of ["/men", "/product/a-shirt", "/checkout", "/api/cart", "/robots.txt", "/administrator"]) assert.ok(pattern.test(p), p);
  for (const p of ["/admin", "/admin/orders", "/api/cron/expire-unpaid", "/api/health", "/_next/static/x.js", "/admin-sw.js", "/admin.webmanifest", "/favicon.ico", "/brand/logo.png"]) {
    assert.ok(!pattern.test(p), p);
  }
});

test("admin links use ADMIN_HOST, else the site address", () => {
  const saved = { ...process.env };
  process.env.ADMIN_HOST = ADMIN;
  assert.equal(adminUrl("/admin/orders/TT-1"), "https://sysadmin.tradeandthings.com/admin/orders/TT-1");
  delete process.env.ADMIN_HOST;
  process.env.NEXT_PUBLIC_SITE_URL = "http://localhost:3000/";
  assert.equal(adminUrl("/admin"), "http://localhost:3000/admin");
  process.env = saved;
});
