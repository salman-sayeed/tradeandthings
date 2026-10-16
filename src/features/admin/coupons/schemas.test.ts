import { test } from "node:test";
import assert from "node:assert/strict";
import { couponSchema, toDhakaInput } from "./schemas.ts";

const base = { code: " eid25 ", type: "percent", value: "25", maxDiscount: "500", minOrder: "", startsAt: "", endsAt: "", usageLimit: "", perPhoneLimit: "1" };

test("coupon codes are upper case and percent coupons stay within 100", () => {
  const c = couponSchema.parse(base);
  assert.equal(c.code, "EID25");
  assert.equal(c.maxDiscount, 500);
  assert.equal(c.minOrder, null);
  assert.equal(c.active, false);
  assert.ok(!couponSchema.safeParse({ ...base, value: "120" }).success);
  assert.equal(couponSchema.parse({ ...base, type: "fixed", value: "200" }).maxDiscount, null, "no cap on fixed coupons");
});

test("dates are read and shown in Dhaka time, and the end follows the start", () => {
  const c = couponSchema.parse({ ...base, startsAt: "2026-10-20T10:00", endsAt: "2026-10-27T23:59" });
  assert.equal(c.startsAt, "2026-10-20T04:00:00.000Z");
  assert.equal(toDhakaInput(c.startsAt), "2026-10-20T10:00");
  assert.ok(!couponSchema.safeParse({ ...base, startsAt: "2026-10-27T10:00", endsAt: "2026-10-20T10:00" }).success);
});
