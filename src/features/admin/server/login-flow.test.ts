import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runPasswordStep, type PasswordStepDeps } from "./login-flow.ts";

/** Fake dependencies: a valid staff login unless overridden. Logs every call. */
function fake(overrides: Partial<Record<keyof PasswordStepDeps, unknown>> = {}) {
  const calls: string[] = [];
  const values = { isLocked: false, turnstileOk: true, signIn: "user-1", isActiveAdmin: true, ...overrides };
  const deps: PasswordStepDeps = {
    isLocked: async () => (calls.push("isLocked"), values.isLocked as boolean),
    turnstileOk: async () => (calls.push("turnstileOk"), values.turnstileOk as boolean),
    signIn: async () => (calls.push("signIn"), values.signIn as string | null),
    isActiveAdmin: async () => (calls.push("isActiveAdmin"), values.isActiveAdmin as boolean),
    signOut: async () => void calls.push("signOut"),
    recordFailure: async () => void calls.push("recordFailure"),
  };
  return { deps, calls };
}

test("a failed Turnstile check is not recorded and never tries the password", async () => {
  const { deps, calls } = fake({ turnstileOk: false });
  assert.equal(await runPasswordStep(deps), "failed");
  assert.ok(!calls.includes("recordFailure"), "must not count toward the email lockout");
  assert.ok(!calls.includes("signIn"));
});

test("5 junk requests with a failed Turnstile check record nothing", async () => {
  const { deps, calls } = fake({ turnstileOk: false });
  for (let i = 0; i < 5; i++) await runPasswordStep(deps);
  assert.equal(calls.filter((c) => c === "recordFailure").length, 0);
});

test("a wrong password is recorded as a failed login", async () => {
  const { deps, calls } = fake({ signIn: null });
  assert.equal(await runPasswordStep(deps), "failed");
  assert.equal(calls.filter((c) => c === "recordFailure").length, 1);
});

test("a non-staff account is signed out and recorded", async () => {
  const { deps, calls } = fake({ isActiveAdmin: false });
  assert.equal(await runPasswordStep(deps), "failed");
  assert.deepEqual(calls.slice(-2), ["signOut", "recordFailure"]);
});

test("a locked email or IP stops before Turnstile and the password", async () => {
  const { deps, calls } = fake({ isLocked: true });
  assert.equal(await runPasswordStep(deps), "failed");
  assert.deepEqual(calls, ["isLocked"]);
});

test("a correct staff login records no failure", async () => {
  const { deps, calls } = fake();
  assert.equal(await runPasswordStep(deps), "ok");
  assert.ok(!calls.includes("recordFailure"));
});

test("logIn uses this flow, and a wrong 2FA code is still recorded as a failed login", () => {
  const login = readFileSync("src/features/admin/server/login.ts", "utf8");
  assert.match(login, /export async function logIn[\s\S]*?runPasswordStep\(/);
  assert.match(login, /challengeAndVerify[\s\S]*?if \(error\) \{[\s\S]*?recordLogin\(staff\.email, ip, false\)/);
});
