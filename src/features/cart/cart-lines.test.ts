import { test } from "node:test";
import assert from "node:assert/strict";
import { addLine, cleanLines, countItems, lineStatus, restoreLine, setLineQty, validSubtotal } from "./cart-lines.ts";
import { CART_LINE_MAX_AGE_MS, MAX_QTY_PER_LINE } from "./constants.ts";
import type { CartLineData } from "./schemas.ts";

const live = (variantId: string, stock: number, unitPrice = 100): CartLineData => ({
  variantId, available: true, sku: "MN-PNJ-101-RED-M", name: "Shirt", slug: "shirt", imageUrl: null, sizeLabel: "M", unitPrice, stock,
});

test("+ stops at min(stock, 10); Only N left at 5 or fewer; the 10 cap says Maximum 10", () => {
  assert.deepEqual(lineStatus(2, live("1", 50)), { problem: null, maxQty: 10, onlyLeft: null, atCap: false });
  assert.equal(lineStatus(10, live("1", 50)).atCap, true);
  assert.equal(lineStatus(10, live("1", 50)).onlyLeft, null, "never 'Only 10 left' when more are in stock");
  assert.deepEqual(lineStatus(1, live("1", 4)), { problem: null, maxQty: 4, onlyLeft: 4, atCap: false });
  assert.equal(lineStatus(3, live("1", 8)).onlyLeft, null);
});

test("problem lines: out of stock, too few units, deleted or hidden", () => {
  assert.equal(lineStatus(1, live("1", 0)).problem, "out_of_stock");
  assert.deepEqual(lineStatus(4, live("1", 2)), { problem: "not_enough_stock", maxQty: 2, onlyLeft: 2, atCap: false });
  assert.equal(lineStatus(1, undefined).problem, "unavailable");
  assert.equal(lineStatus(1, { ...live("1", 9), available: false }).problem, "unavailable");
});

test("subtotal counts only lines without problems", () => {
  const items = [
    { variantId: "1", qty: 2, addedAt: NOW },
    { variantId: "2", qty: 1, addedAt: NOW },
    { variantId: "3", qty: 5, addedAt: NOW },
  ];
  assert.equal(validSubtotal(items, [live("1", 9, 1200), live("2", 0, 500), live("3", 2, 300)]), 2400);
});

test("quantity changes stay between 1 and 10; Undo puts a line back where it was", () => {
  const items = [
    { variantId: "1", qty: 1, addedAt: NOW },
    { variantId: "2", qty: 1, addedAt: NOW },
  ];
  assert.equal(setLineQty(items, "1", 0)[0]!.qty, 1);
  assert.equal(setLineQty(items, "1", 99)[0]!.qty, MAX_QTY_PER_LINE);
  const removed = items[0]!;
  assert.deepEqual(restoreLine([items[1]!], removed, 0), items);
  assert.deepEqual(restoreLine(items, removed, 0), items, "restoring twice changes nothing");
});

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
