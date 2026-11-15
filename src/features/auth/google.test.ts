import assert from "node:assert/strict";
import { test } from "node:test";
import { afterSignIn, completeProfileHref, googleSignInDecision, googleStartHref, isLoginError } from "./google.ts";

test("a Google-only login signs in", () => {
  assert.equal(googleSignInDecision({ providers: ["google"], isStaff: false }), "ok");
});

test("Google linked into a password account is refused, never merged (AUTH.md 7)", () => {
  assert.equal(googleSignInDecision({ providers: ["email", "google"], isStaff: false }), "linked");
  assert.equal(googleSignInDecision({ providers: ["google", "email"], isStaff: false }), "linked");
});

test("a login without a Google identity is refused", () => {
  assert.equal(googleSignInDecision({ providers: ["email"], isStaff: false }), "linked");
  assert.equal(googleSignInDecision({ providers: [], isStaff: false }), "linked");
});

test("staff are refused first, whatever their identities", () => {
  assert.equal(googleSignInDecision({ providers: ["google"], isStaff: true }), "staff");
  assert.equal(googleSignInDecision({ providers: ["email", "google"], isStaff: true }), "staff");
});

test("no phone sends the customer to the phone step, keeping next", () => {
  assert.equal(afterSignIn(null, undefined), "/complete-profile");
  assert.equal(afterSignIn(null, "/checkout"), "/complete-profile?next=%2Fcheckout");
  assert.equal(afterSignIn("01711000601", "/checkout"), "/checkout");
  assert.equal(afterSignIn("01711000601", "https://evil.com"), "/account");
  assert.equal(completeProfileHref("//evil.com"), "/complete-profile");
});

test("the Google start link carries only a safe next", () => {
  assert.equal(googleStartHref(), "/auth/google");
  assert.equal(googleStartHref("/checkout"), "/auth/google?next=%2Fcheckout");
  assert.equal(googleStartHref("//evil.com"), "/auth/google");
});

test("only fixed login error codes are shown", () => {
  assert.equal(isLoginError("google_linked"), true);
  assert.equal(isLoginError("<script>"), false);
});
