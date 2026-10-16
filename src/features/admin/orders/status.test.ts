import { test } from "node:test";
import assert from "node:assert/strict";
import { badRate, nextStatuses } from "./status.ts";

test("only the moves set_order_status allows", () => {
  assert.deepEqual(nextStatuses("pending_confirmation"), ["confirmed", "cancelled"]);
  assert.deepEqual(nextStatuses("packed"), ["shipped", "cancelled"]);
  assert.deepEqual(nextStatuses("shipped"), ["delivered", "cancelled", "returned"]);
  assert.deepEqual(nextStatuses("delivered"), ["returned"]);
  assert.deepEqual(nextStatuses("cancelled"), []);
  assert.deepEqual(nextStatuses("returned"), []);
  assert.deepEqual(nextStatuses("nonsense"), []);
});

test("cancelled and returned rate", () => {
  assert.equal(badRate(0, 0, 0), null);
  assert.equal(badRate(4, 1, 0), 25);
  assert.equal(badRate(3, 1, 1), 67);
});
