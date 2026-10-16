import { test } from "node:test";
import assert from "node:assert/strict";
import { newOrderPayload, sendToAll } from "./payload.ts";

test("the notification shows number, total and district, and opens the order", () => {
  const p = newOrderPayload({ orderNumber: "TT-482916037524", total: 2300, district: "Dhaka" });
  assert.equal(p.body, "TT-482916037524 · ৳2,300 · Dhaka");
  assert.equal(p.url, "/admin/orders/TT-482916037524");
  assert.equal(p.tag, "TT-482916037524");
});

test("one failing device does not stop the others; 404 and 410 are dead", async () => {
  const subs = [1, 2, 3, 4].map((id) => ({ id, endpoint: `https://push.example/${id}`, p256dh: "k", auth: "a" }));
  const result = await sendToAll(subs, async (s) => {
    if (s.id === 2) throw Object.assign(new Error("gone"), { statusCode: 410 });
    if (s.id === 3) throw Object.assign(new Error("busy"), { statusCode: 503 });
    if (s.id === 4) throw Object.assign(new Error("not found"), { statusCode: 404 });
  });
  assert.deepEqual(result, { delivered: [1], dead: [2, 4] });
});
