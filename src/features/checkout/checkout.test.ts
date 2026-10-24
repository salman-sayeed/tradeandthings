import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, placeOrderSchema, shippingSchema } from "./schemas.ts";
import { botSignal, MIN_FILL_MS, turnstileDecision } from "./server/antiFraud.ts";
import { errorCode, GENERIC_ERROR, orderErrorMessage } from "./server/orderErrors.ts";

const shipping = {
  customerName: "Salman Sayeed",
  phone: "01712345678",
  email: "",
  districtId: "14",
  areaId: "131",
  address: "House 12, Road 5, Dhanmondi",
  note: "",
};

test("phone formats 01…, 8801… and +8801… all normalise; others are refused", () => {
  assert.equal(normalizePhone("01712345678"), "01712345678");
  assert.equal(normalizePhone("8801712345678"), "01712345678");
  assert.equal(normalizePhone("+880 1712-345678"), "01712345678");
  assert.equal(normalizePhone("01212345678"), null, "operator digit 2 does not exist");
  assert.equal(normalizePhone("0171234567"), null);
  assert.equal(normalizePhone("abc"), null);
});

test("shipping rules match CHECKOUT.md section 4", () => {
  const ok = shippingSchema.safeParse(shipping);
  assert.ok(ok.success);
  assert.equal(ok.data.districtId, 14);
  assert.equal(ok.data.email, undefined, "empty email is optional");
  assert.ok(shippingSchema.safeParse({ ...shipping, customerName: "সালমান সাঈদ" }).success, "Bangla names are allowed");
  assert.ok(shippingSchema.safeParse({ ...shipping, customerName: "O'Neil-Rahman Jr." }).success);
  assert.ok(!shippingSchema.safeParse({ ...shipping, customerName: "<script>" }).success);
  assert.ok(!shippingSchema.safeParse({ ...shipping, customerName: "A" }).success);
  assert.ok(shippingSchema.safeParse({ ...shipping, address: "Dhaka" }).success, "a short address is fine");
  const noAddress = shippingSchema.safeParse({ ...shipping, address: "  " });
  assert.ok(noAddress.success, "address is optional");
  assert.equal(noAddress.data.address, undefined, "an empty address is sent as nothing");
  assert.ok(shippingSchema.safeParse({ ...shipping, address: undefined }).success);
  assert.ok(!shippingSchema.safeParse({ ...shipping, address: "x".repeat(1001) }).success, "address is capped at 1000");
  assert.ok(!shippingSchema.safeParse({ ...shipping, areaId: "" }).success, "area is required");
  assert.ok(!shippingSchema.safeParse({ ...shipping, email: "not-an-email" }).success);
  assert.ok(!shippingSchema.safeParse({ ...shipping, note: "x".repeat(301) }).success);
});

test("place order input: quantities 1 to 10, a uuid key, terms accepted", () => {
  const base = {
    ...shipping,
    items: [{ variantId: "12", qty: 2 }],
    paymentMethod: "cod",
    idempotencyKey: "6f1c1e5e-6a3b-4d0e-9a47-0c9a4b8f2d11",
    expectedTotal: 2500,
    turnstileToken: "token",
    website: "",
    fillMs: 9000,
    acceptedTerms: true,
  };
  assert.ok(placeOrderSchema.safeParse(base).success);
  assert.ok(!placeOrderSchema.safeParse({ ...base, items: [{ variantId: "12", qty: 11 }] }).success);
  assert.ok(!placeOrderSchema.safeParse({ ...base, items: [] }).success);
  assert.ok(!placeOrderSchema.safeParse({ ...base, idempotencyKey: "1" }).success);
  assert.ok(!placeOrderSchema.safeParse({ ...base, acceptedTerms: false }).success);
  assert.ok(!placeOrderSchema.safeParse({ ...base, expectedTotal: -1 }).success);
});

test("honeypot and minimum fill time", () => {
  assert.equal(botSignal({ website: "", fillMs: MIN_FILL_MS }), null);
  assert.equal(botSignal({ website: "http://spam", fillMs: 60_000 }), "honeypot");
  assert.equal(botSignal({ website: "", fillMs: 1200 }), "too_fast");
});

test("Turnstile: on means a failed check stops the order; off lets it through unflagged", async () => {
  assert.deepEqual(await turnstileDecision(true, async () => true), { allowed: true, unverified: false });
  assert.deepEqual(await turnstileDecision(true, async () => false), { allowed: false, unverified: false });
  let called = false;
  const off = await turnstileDecision(false, async () => ((called = true), false));
  assert.deepEqual(off, { allowed: true, unverified: false });
  assert.equal(called, false, "no Cloudflare call when switched off");
});

test("place_order error codes become customer messages", () => {
  assert.equal(orderErrorMessage("invalid_phone", null, "017").field, "phone");
  assert.equal(orderErrorMessage("invalid_area", null, "017").field, "areaId");
  const coupon = orderErrorMessage("coupon_invalid", "Minimum order ৳2000 required", "017");
  assert.equal(coupon.field, "coupon");
  assert.equal(coupon.message, "Minimum order ৳2000 required");
  assert.equal(orderErrorMessage("price_changed", "4800", "017").refreshQuote, true);
  assert.equal(orderErrorMessage("cart_problems", "[]", "017").refreshQuote, true);
  assert.match(orderErrorMessage("blocked", null, "01700000000").message, /01700000000/);
  assert.equal(orderErrorMessage("something_new", null, "017").message, GENERIC_ERROR);
  assert.equal(errorCode("invalid_transition: confirmed -> packed"), "invalid_transition");
  assert.equal(errorCode("rate_limited"), "rate_limited");
});
