import { test } from "node:test";
import assert from "node:assert/strict";
import { changeAgainst, salesByDay } from "./sales.ts";

test("sales are added up per Dhaka day, oldest first, empty days kept", () => {
  const days = salesByDay([
    { placedAt: "2026-10-22T03:00:00Z", total: 1000 }, // 09:00 Dhaka, 22 Oct
    { placedAt: "2026-10-21T19:00:00Z", total: 500 }, // 01:00 Dhaka, 22 Oct
    { placedAt: "2026-10-21T10:00:00Z", total: 300 }, // 16:00 Dhaka, 21 Oct
    { placedAt: "2026-10-01T10:00:00Z", total: 999 }, // outside the week
  ], "2026-10-22", 3);
  assert.deepEqual(days, [
    { day: "2026-10-20", total: 0, orders: 0 },
    { day: "2026-10-21", total: 300, orders: 1 },
    { day: "2026-10-22", total: 1500, orders: 2 },
  ]);
});

test("the change against yesterday", () => {
  assert.equal(changeAgainst(1180, 1000), 18);
  assert.equal(changeAgainst(500, 0), null);
});
