import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldName, SETTINGS, settingsSchema } from "./schemas.ts";

const valid = Object.fromEntries(SETTINGS.map((s) => [fieldName(s.key), s.kind === "switch" ? "on" : String(s.min)]));

test("every setting is read from its own field, switches as booleans", () => {
  const parsed = settingsSchema.parse(valid);
  assert.equal(parsed[fieldName("checkout.turnstile_enabled")], true);
  assert.equal(settingsSchema.parse({ ...valid, [fieldName("checkout.turnstile_enabled")]: undefined })[fieldName("checkout.turnstile_enabled")], false);
});

test("numbers outside their range are refused", () => {
  assert.ok(!settingsSchema.safeParse({ ...valid, [fieldName("orders.unpaid_expiry_hours")]: "0" }).success);
  assert.ok(!settingsSchema.safeParse({ ...valid, [fieldName("orders.unpaid_expiry_hours")]: "2.5" }).success);
});

test("the order email switch is a boolean, off when unticked", () => {
  const key = fieldName("email.order_confirmation_enabled");
  assert.equal(settingsSchema.parse(valid)[key], true);
  assert.equal(settingsSchema.parse({ ...valid, [key]: undefined })[key], false);
});
