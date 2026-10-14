import { test } from "node:test";
import assert from "node:assert/strict";
import { decideAccess, MAX_SESSION_SECONDS, safeNextPath, type SessionClaims } from "./access.ts";

const now = 1_800_000_000;
const signedIn = now - 60;
const aal1: SessionClaims = { aal: "aal1", amr: [{ method: "password", timestamp: signedIn }] };
const aal2: SessionClaims = {
  aal: "aal2",
  amr: [
    { method: "totp", timestamp: signedIn + 30 },
    { method: "password", timestamp: signedIn },
  ],
};
const admin = { active: true, roles: ["admin"] };
const sysAdmin = { active: true, roles: ["system_admin"] };

test("no session goes to login", () => {
  assert.equal(decideAccess({ claims: null, staff: null, required: "any", nowSeconds: now }), "login");
});

test("a password-only (aal1) admin session is never let in", () => {
  assert.equal(decideAccess({ claims: aal1, staff: admin, required: "any", nowSeconds: now }), "verify");
  assert.equal(decideAccess({ claims: aal1, staff: sysAdmin, required: "system_admin", nowSeconds: now }), "verify");
  assert.equal(decideAccess({ claims: { amr: aal1.amr }, staff: admin, required: "any", nowSeconds: now }), "verify");
});

test("aal2 admin is let in; non-staff, inactive and roleless are not", () => {
  assert.equal(decideAccess({ claims: aal2, staff: admin, required: "any", nowSeconds: now }), "ok");
  assert.equal(decideAccess({ claims: aal2, staff: null, required: "any", nowSeconds: now }), "not_staff");
  assert.equal(decideAccess({ claims: aal2, staff: { active: false, roles: ["admin"] }, required: "any", nowSeconds: now }), "not_staff");
  assert.equal(decideAccess({ claims: aal2, staff: { active: true, roles: ["customer"] }, required: "any", nowSeconds: now }), "not_staff");
});

test("System Admin pages refuse an Admin", () => {
  assert.equal(decideAccess({ claims: aal2, staff: admin, required: "system_admin", nowSeconds: now }), "forbidden");
  assert.equal(decideAccess({ claims: aal2, staff: sysAdmin, required: "system_admin", nowSeconds: now }), "ok");
});

test("sessions end 8 hours after the password step, even if refreshed", () => {
  const atLimit = signedIn + MAX_SESSION_SECONDS;
  assert.equal(decideAccess({ claims: aal2, staff: admin, required: "any", nowSeconds: atLimit }), "ok");
  assert.equal(decideAccess({ claims: aal2, staff: admin, required: "any", nowSeconds: atLimit + 1 }), "expired");
  assert.equal(decideAccess({ claims: { aal: "aal2" }, staff: admin, required: "any", nowSeconds: now }), "expired");
});

test("next path stays on /admin of this site", () => {
  assert.equal(safeNextPath("/admin/products?q=shirt"), "/admin/products?q=shirt");
  assert.equal(safeNextPath("/admin"), "/admin");
  for (const bad of [
    undefined, "", "https://evil.example/admin", "//evil.example/admin", "/\\evil.example",
    "/admin//evil.example", "/administrator", "/admin/login", "/admin/login/verify", "/admin/../checkout",
    "javascript:alert(1)", "/shop",
  ]) {
    assert.equal(safeNextPath(bad), "/admin/orders", String(bad));
  }
});
