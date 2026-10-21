import { test } from "node:test";
import assert from "node:assert/strict";
import { addLine, cleanLines, countItems } from "./cart-lines.ts";
import { CART_LINE_MAX_AGE_MS, MAX_QTY_PER_LINE } from "./constants.ts";

const NOW = 1_800_000_000_000;

test("adding the same variant again raises its quantity, keyed by variant id", () => {
  let items = addLine([], "12", NOW);
  items = addLine(items, "12", NOW + 1);
  items = addLine(items, "13", NOW + 2);
  assert.deepEqual(items, [
    { variantId: "12", qty: 2, addedAt: NOW },
    { variantId: "13", qty: 1, addedAt: NOW + 2 },
  ]);
  assert.equal(countItems(items), 3);
});

test("quantity stops at the per-line maximum", () => {
  let items = addLine([], "5", NOW);
  for (let i = 0; i < 20; i++) items = addLine(items, "5", NOW);
  assert.equal(items[0]!.qty, MAX_QTY_PER_LINE);
});

test("the product page adds several units at once, still capped", () => {
  let items = addLine([], "7", NOW, 3);
  assert.equal(items[0]!.qty, 3);
  items = addLine(items, "7", NOW, 9);
  assert.equal(items[0]!.qty, MAX_QTY_PER_LINE);
});

test("stored lines: invalid data is dropped, old lines expire, quantities are capped", () => {
  assert.deepEqual(cleanLines("garbage", NOW), []);
  assert.deepEqual(cleanLines([{ variantId: "1; drop", qty: 1, addedAt: NOW }], NOW), []);
  const kept = cleanLines(
    [
      { variantId: "1", qty: 2, addedAt: NOW - CART_LINE_MAX_AGE_MS - 1 },
      { variantId: "2", qty: 99, addedAt: NOW - 1000 },
    ],
    NOW,
  );
  assert.deepEqual(kept, [{ variantId: "2", qty: MAX_QTY_PER_LINE, addedAt: NOW - 1000 }]);
});
