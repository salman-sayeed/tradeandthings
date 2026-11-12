import assert from "node:assert/strict";
import { test } from "node:test";
import {
  forgotPasswordSchema,
  identifierKey,
  loginSchema,
  parseIdentifier,
  registerSchema,
  resetPasswordSchema,
  safeNext,
} from "./schemas.ts";

const register = {
  fullName: "Alice Rahman",
  email: " Alice@Example.COM ",
  phone: "+880 1711-000111",
  password: "12345678",
  confirm: "12345678",
};

test("register: normalises email and phone", () => {
  const r = registerSchema.parse(register);
  assert.equal(r.email, "alice@example.com");
  assert.equal(r.phone, "01711000111");
  assert.equal(r.website, "");
});

test("register: password length 8 and 32 pass, 7 and 33 fail", () => {
  for (const [len, ok] of [[7, false], [8, true], [32, true], [33, false]] as const) {
    const password = "a".repeat(len);
    assert.equal(registerSchema.safeParse({ ...register, password, confirm: password }).success, ok, `length ${len}`);
  }
});

test("register: passwords are never trimmed", () => {
  const r = registerSchema.parse({ ...register, password: " pass word ", confirm: " pass word " });
  assert.equal(r.password, " pass word ");
});

test("register: confirm must match", () => {
  const r = registerSchema.safeParse({ ...register, confirm: "different1" });
  assert.equal(r.success, false);
  assert.deepEqual(r.error?.issues[0]?.path, ["confirm"]);
});

test("register: bad name, email and phone are refused", () => {
  assert.equal(registerSchema.safeParse({ ...register, fullName: "A" }).success, false);
  assert.equal(registerSchema.safeParse({ ...register, email: "not-an-email" }).success, false);
  assert.equal(registerSchema.safeParse({ ...register, phone: "0121234567" }).success, false);
});

test("reset: same password rules and confirm", () => {
  assert.equal(resetPasswordSchema.safeParse({ tokenHash: "x", password: "1234567", confirm: "1234567" }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ tokenHash: "x", password: "12345678", confirm: "12345678" }).success, true);
  assert.equal(resetPasswordSchema.safeParse({ tokenHash: "", password: "12345678", confirm: "12345678" }).success, false);
});

test("forgot: email only", () => {
  assert.equal(forgotPasswordSchema.parse({ email: "A@B.co" }).email, "a@b.co");
  assert.equal(forgotPasswordSchema.safeParse({ email: "01711000111" }).success, false);
});

test("login: remember me checkbox", () => {
  assert.equal(loginSchema.parse({ identifier: "x", password: "y", remember: "on" }).remember, true);
  assert.equal(loginSchema.parse({ identifier: "x", password: "y" }).remember, false);
});

test("login by phone: every phone form resolves to the same 01 number", () => {
  for (const input of ["01711000111", "+8801711000111", "8801711000111", "017 1100-0111"]) {
    assert.deepEqual(parseIdentifier(input), { kind: "phone", phone: "01711000111" }, input);
  }
});

test("login: with @ it is an email, lower case", () => {
  assert.deepEqual(parseIdentifier(" Bob@Test.Local "), { kind: "email", email: "bob@test.local" });
});

test("login: neither email nor phone gives null", () => {
  assert.equal(parseIdentifier("bob"), null);
  assert.equal(parseIdentifier("01211000111"), null);
  assert.equal(parseIdentifier("bob@"), null);
});

test("identifierKey: one key per account however it is typed", () => {
  assert.equal(identifierKey(parseIdentifier("+8801711000111")!), identifierKey(parseIdentifier("01711000111")!));
  assert.equal(identifierKey(parseIdentifier("A@B.co")!), "e:a@b.co");
});

test("safeNext: same-site paths only", () => {
  assert.equal(safeNext("/checkout"), "/checkout");
  assert.equal(safeNext("/men/shirts?page=2"), "/men/shirts?page=2");
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "evil.com", "", undefined, "/login", "/admin", "/register?x=1"]) {
    assert.equal(safeNext(bad), "/account", String(bad));
  }
});
