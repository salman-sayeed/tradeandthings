import { test } from "node:test";
import assert from "node:assert/strict";
import { blockSchema, normalizeIp, normalizePhone } from "./schemas.ts";

test("phones are stored the way place_order compares them", () => {
  assert.equal(normalizePhone("01712-345678"), "01712345678");
  assert.equal(normalizePhone("+8801712345678"), "01712345678");
  assert.equal(normalizePhone("8801712345678"), "01712345678");
  assert.equal(normalizePhone("01212345678"), null);
  assert.equal(normalizePhone("0171234567"), null);
});

test("IPs are stored as Postgres host() prints them", () => {
  assert.equal(normalizeIp(" 103.4.5.6 "), "103.4.5.6");
  assert.equal(normalizeIp("2001:DB8:0:0:0:0:0:1"), "2001:db8::1");
  assert.equal(normalizeIp("999.1.1.1"), null);
  assert.equal(normalizeIp("example.com"), null);
});

test("a block needs a valid value and a reason", () => {
  assert.equal(blockSchema.safeParse({ kind: "phone", value: "01712345678", reason: "" }).success, false);
  assert.equal(blockSchema.safeParse({ kind: "ip", value: "nope", reason: "fake orders" }).success, false);
  const ok = blockSchema.safeParse({ kind: "phone", value: "+880 1712 345678", reason: "fake orders" });
  assert.equal(ok.success && ok.data.value, "01712345678");
});
