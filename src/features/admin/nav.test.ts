import { test } from "node:test";
import assert from "node:assert/strict";
import { isCurrentLink, navGroupsFor, sectionFor } from "./nav.ts";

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

test("the top bar names the group and page, also on pages under a link", () => {
  assert.deepEqual(sectionFor("/admin"), { group: "Sales", label: "Dashboard" });
  assert.deepEqual(sectionFor("/admin/products/12"), { group: "Catalog", label: "Products" });
  assert.deepEqual(sectionFor("/admin/password"), { group: "Account", label: "Change password" });
  assert.equal(sectionFor("/admin/nowhere"), null);
});

test("every link has an icon", () => {
  for (const link of navGroupsFor(["system_admin"]).flatMap((g) => g.links)) assert.ok(link.icon, link.href);
});

test("Store holds Home content and Settings; Delivery, Payments, Coupons and Content pages are Settings tabs", () => {
  const store = navGroupsFor(["admin"]).find((g) => g.label === "Store")!;
  assert.deepEqual(store.links.map((l) => l.href), ["/admin/home", "/admin/settings"]);
  assert.deepEqual(sectionFor("/admin/settings/content/about"), { group: "Store", label: "Settings" });
});
