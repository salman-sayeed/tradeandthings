import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CUSTOMER_PATHS } from "./app-mode.ts";
import { customerCookieOptions, hasAccountMarker, markerCookie, withPersistence } from "./customer-cookies.ts";

test("customer session cookie: own name, httpOnly, secure in production", () => {
  const o = customerCookieOptions(true);
  assert.equal(o.name, "sb-tt-customer");
  assert.equal(o.httpOnly, true);
  assert.equal(o.secure, true);
  assert.equal(customerCookieOptions(false).secure, false);
});

test("Remember me on keeps the cookie lifetime", () => {
  assert.deepEqual(withPersistence({ maxAge: 100, path: "/" }, "1"), { maxAge: 100, path: "/" });
  assert.deepEqual(withPersistence({ maxAge: 100 }, undefined), { maxAge: 100 });
});

test("Remember me off makes session cookies, but deletions still delete", () => {
  assert.deepEqual(withPersistence({ maxAge: 100, expires: new Date(Date.now() + 1e6), path: "/" }, "s"), { path: "/" });
  assert.deepEqual(withPersistence({ maxAge: 0 }, "s"), { maxAge: 0 });
  const past = new Date(0);
  assert.deepEqual(withPersistence({ expires: past }, "s"), { expires: past });
});

test("marker cookie: readable by the navbar, lifetime follows Remember me", () => {
  const on = markerCookie(true, true);
  assert.equal(on.value, "1");
  assert.equal(on.options.httpOnly, false);
  assert.ok((on.options as { maxAge?: number }).maxAge! > 0);
  const off = markerCookie(false, true);
  assert.equal(off.value, "s");
  assert.equal((off.options as { maxAge?: number }).maxAge, undefined);
});

test("hasAccountMarker reads document.cookie", () => {
  assert.equal(hasAccountMarker("_ga=1; tt-account=s; x=2"), true);
  assert.equal(hasAccountMarker("_ga=1; not-tt-account=1"), false);
  assert.equal(hasAccountMarker(""), false);
});

test("the proxy matcher lists every customer path (it must be a literal)", () => {
  const proxy = readFileSync(new URL("../proxy.ts", import.meta.url), "utf8");
  for (const path of CUSTOMER_PATHS) {
    // Prefix-only paths (no page of their own) are matched with :path*.
    const literal = path === "/auth" || path === "/api/account" ? `"${path}/:path*"` : `"${path}"`;
    assert.ok(proxy.includes(literal), `${literal} missing from src/proxy.ts matcher`);
  }
});
