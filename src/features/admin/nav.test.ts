import { test } from "node:test";
import assert from "node:assert/strict";
import { isCurrentLink, navGroupsFor } from "./nav.ts";

test("the System Admin group is shown only to System Admins", () => {
  assert.deepEqual(navGroupsFor(["admin"]).map((g) => g.label), ["Sales", "Catalog", "Store"]);
  assert.deepEqual(navGroupsFor(["system_admin"]).map((g) => g.label), ["Sales", "Catalog", "Store", "System Admin"]);
});

test("only the Orders link carries the order badge", () => {
  const badged = navGroupsFor(["system_admin"]).flatMap((g) => g.links).filter((l) => l.orderBadge);
  assert.deepEqual(badged.map((l) => l.href), ["/admin/orders"]);
});

test("the current page is highlighted, including pages under a link", () => {
  assert.ok(isCurrentLink("/admin", "/admin"));
  assert.ok(!isCurrentLink("/admin/orders", "/admin"));
  assert.ok(isCurrentLink("/admin/orders/TT-1", "/admin/orders"));
  assert.ok(isCurrentLink("/admin/stock/consignments", "/admin/stock"));
  assert.ok(!isCurrentLink("/admin/stockroom", "/admin/stock"));
});
