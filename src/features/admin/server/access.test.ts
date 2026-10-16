import { test } from "node:test";
import assert from "node:assert/strict";
import { decideAccess, safeNextPath, type SessionClaims } from "./access.ts";

const issued = 1_800_000_000;
const aal1: SessionClaims = { aal: "aal1", iat: issued };
const aal2: SessionClaims = { aal: "aal2", iat: issued };
const admin = { active: true, roles: ["admin"] };
const sysAdmin = { active: true, roles: ["system_admin"] };

test("no session goes to login", () => {
  assert.equal(decideAccess({ claims: null, staff: null, required: "any"}), "login");
});

test("a password-only (aal1) admin session is never let in", () => {
  assert.equal(decideAccess({ claims: aal1, staff: admin, required: "any"}), "verify");
  assert.equal(decideAccess({ claims: aal1, staff: sysAdmin, required: "system_admin"}), "verify");
  assert.equal(decideAccess({ claims: { iat: issued }, staff: admin, required: "any"}), "verify");
});

test("aal2 admin is let in; non-staff, inactive and roleless are not", () => {
  assert.equal(decideAccess({ claims: aal2, staff: admin, required: "any"}), "ok");
  assert.equal(decideAccess({ claims: aal2, staff: null, required: "any"}), "not_staff");
  assert.equal(decideAccess({ claims: aal2, staff: { active: false, roles: ["admin"] }, required: "any"}), "not_staff");
  assert.equal(decideAccess({ claims: aal2, staff: { active: true, roles: ["customer"] }, required: "any"}), "not_staff");
});

test("System Admin pages refuse an Admin", () => {
  assert.equal(decideAccess({ claims: aal2, staff: admin, required: "system_admin"}), "forbidden");
  assert.equal(decideAccess({ claims: aal2, staff: sysAdmin, required: "system_admin"}), "ok");
});

test("sessions have no time limit; a forced logout refuses older tokens", () => {
  const years = { aal: "aal2", iat: issued - 3 * 365 * 24 * 60 * 60 };
  assert.equal(decideAccess({ claims: years, staff: admin, required: "any" }), "ok");
  const loggedOut = { ...admin, sessionsRevokedAt: issued + 0.5 };
  assert.equal(decideAccess({ claims: aal2, staff: loggedOut, required: "any" }), "revoked");
  assert.equal(decideAccess({ claims: { aal: "aal2", iat: issued + 1 }, staff: loggedOut, required: "any" }), "ok");
  assert.equal(decideAccess({ claims: { aal: "aal2" }, staff: loggedOut, required: "any" }), "revoked");
  assert.equal(decideAccess({ claims: aal2, staff: { ...sysAdmin, sessionsRevokedAt: issued }, required: "system_admin" }), "revoked");
});

test("next path stays on /admin of this site", () => {
  assert.equal(safeNextPath("/admin/products?q=shirt"), "/admin/products?q=shirt");
  assert.equal(safeNextPath("/admin"), "/admin");
  assert.equal(safeNextPath("/admin/orders"), "/admin/orders");
  for (const bad of [
    undefined, "", "https://evil.example/admin", "//evil.example/admin", "/\\evil.example",
    "/admin//evil.example", "/administrator", "/admin/login", "/admin/login/verify", "/admin/../checkout",
    "javascript:alert(1)", "/shop",
  ]) {
    assert.equal(safeNextPath(bad), "/admin", String(bad));
  }
});
