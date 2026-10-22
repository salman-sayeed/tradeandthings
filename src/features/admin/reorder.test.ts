import { test } from "node:test";
import assert from "node:assert/strict";
import { moveInOrder } from "./reorder.ts";

test("moving a row swaps it with its neighbour and re-spaces the list", () => {
  const rows = [{ id: 1, sortOrder: 10 }, { id: 2, sortOrder: 20 }, { id: 3, sortOrder: 30 }];
  assert.deepEqual(moveInOrder(rows, 3, "up"), [{ id: 3, sortOrder: 20 }, { id: 2, sortOrder: 30 }]);
  assert.deepEqual(moveInOrder(rows, 1, "down"), [{ id: 2, sortOrder: 10 }, { id: 1, sortOrder: 20 }]);
});

test("the ends do not move, and equal numbers still swap", () => {
  const rows = [{ id: 1, sortOrder: 10 }, { id: 2, sortOrder: 20 }];
  assert.deepEqual(moveInOrder(rows, 1, "up"), []);
  assert.deepEqual(moveInOrder(rows, 2, "down"), []);
  const equal = [{ id: 5, sortOrder: 0 }, { id: 6, sortOrder: 0 }];
  assert.deepEqual(moveInOrder(equal, 6, "up"), [{ id: 6, sortOrder: 10 }, { id: 5, sortOrder: 20 }]);
});
