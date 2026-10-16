import { test } from "node:test";
import assert from "node:assert/strict";
import { adjustmentFor, adjustSchema, reasonFor } from "./schemas.ts";

test("each kind writes the right movement type and sign", () => {
  assert.deepEqual(adjustmentFor("stock_in", "remove", 5), { type: "stock_in", qtyChange: 5 });
  assert.deepEqual(adjustmentFor("damaged", "add", 2), { type: "damaged", qtyChange: -2 });
  assert.deepEqual(adjustmentFor("whatsapp_sale", "add", 1), { type: "adjustment", qtyChange: -1 });
  assert.deepEqual(adjustmentFor("phone_sale", "add", 3), { type: "adjustment", qtyChange: -3 });
  assert.deepEqual(adjustmentFor("recount", "add", 4), { type: "adjustment", qtyChange: 4 });
  assert.deepEqual(adjustmentFor("recount", "remove", 4), { type: "adjustment", qtyChange: -4 });
});

test("the reason is the kind plus the note", () => {
  assert.equal(reasonFor("damaged", ""), "Damaged");
  assert.equal(reasonFor("whatsapp_sale", "Rina, 2 pcs"), "WhatsApp sale: Rina, 2 pcs");
});

test("stock in needs a consignment; a recount needs a note", () => {
  const base = { variantId: "1", direction: "add", qty: "2", note: "", consignment: "" };
  assert.equal(adjustSchema.safeParse({ ...base, kind: "stock_in" }).success, false);
  assert.equal(adjustSchema.safeParse({ ...base, kind: "stock_in", consignment: "3" }).success, true);
  assert.equal(adjustSchema.safeParse({ ...base, kind: "recount" }).success, false);
  assert.equal(adjustSchema.safeParse({ ...base, kind: "damaged", qty: "0" }).success, false);
  assert.equal(adjustSchema.safeParse({ ...base, kind: "damaged", qty: "1.5" }).success, false);
  assert.equal(adjustSchema.safeParse({ ...base, kind: "damaged" }).success, true);
});
