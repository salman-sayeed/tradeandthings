import { test } from "node:test";
import assert from "node:assert/strict";
import { addRecent, cleanRecent } from "./recent-orders.ts";
import { lookupSchema, normalizeOrderNumber, paymentSchema } from "./schemas.ts";
import { buildTimeline, showPaymentPanel } from "./timeline.ts";

const NOW = 1_800_000_000_000;
const DAY = 24 * 60 * 60 * 1000;

test("order numbers: spaces, dashes and lowercase are cleaned", () => {
  assert.equal(normalizeOrderNumber("TT-482916037524"), "TT-482916037524");
  assert.equal(normalizeOrderNumber("tt 4829 1603 7524"), "TT-482916037524");
  assert.equal(normalizeOrderNumber("482916037524"), "TT-482916037524");
  assert.equal(normalizeOrderNumber("TT-48291603752"), null);
  assert.equal(normalizeOrderNumber("XX-482916037524"), null);
  assert.deepEqual(lookupSchema.parse({ number: "tt-482916037524", phone: "+8801712345678" }), {
    number: "TT-482916037524",
    phone: "01712345678",
  });
});

test("payment form: TrxID 4 to 40 characters, sender optional", () => {
  const base = { number: "TT-482916037524", phone: "01712345678", reference: "8K2J9XQ1", sender: "" };
  assert.equal(paymentSchema.parse(base).sender, undefined);
  assert.ok(!paymentSchema.safeParse({ ...base, reference: "abc" }).success);
  assert.ok(!paymentSchema.safeParse({ ...base, reference: "x".repeat(41) }).success);
});

test("timeline: done steps get their dates, the current step is highlighted", () => {
  const t = buildTimeline("packed", [
    { status: "pending_confirmation", at: "2026-10-12T04:10:00Z" },
    { status: "confirmed", at: "2026-10-12T06:00:00Z" },
    { status: "packed", at: "2026-10-13T06:00:00Z" },
  ]);
  assert.deepEqual(t.steps.map((s) => s.state), ["done", "done", "current", "upcoming", "upcoming"]);
  assert.equal(t.steps[1]!.at, "2026-10-12T06:00:00Z");
  assert.equal(t.steps[3]!.at, null);
  assert.equal(t.ended, null);
});

test("cancelled: a status box, reached steps kept (grayed), nothing current", () => {
  const t = buildTimeline("cancelled", [
    { status: "pending_confirmation", at: "2026-10-12T04:10:00Z" },
    { status: "confirmed", at: "2026-10-12T06:00:00Z" },
    { status: "cancelled", at: "2026-10-12T08:00:00Z" },
  ]);
  assert.deepEqual(t.ended, { status: "cancelled", at: "2026-10-12T08:00:00Z" });
  assert.deepEqual(t.steps.map((s) => s.state), ["done", "done", "upcoming", "upcoming", "upcoming"]);
});

test("payment panel: bKash or bank, until paid, never on a cancelled order", () => {
  const o = { needsPaymentProof: true, paymentStatus: "unpaid" as const, status: "pending_confirmation" as const };
  assert.equal(showPaymentPanel(o), true);
  assert.equal(showPaymentPanel({ ...o, paymentStatus: "awaiting_verification" }), true);
  assert.equal(showPaymentPanel({ ...o, paymentStatus: "paid" }), false);
  assert.equal(showPaymentPanel({ ...o, status: "cancelled" }), false);
  assert.equal(showPaymentPanel({ ...o, needsPaymentProof: false }), false, "cash on delivery has no panel");
});

test("recent orders: newest first, 10 at most, 90 days, junk dropped", () => {
  let list: ReturnType<typeof cleanRecent> = [];
  for (let i = 0; i < 12; i++) {
    list = addRecent(list, { number: `TT-${String(i).padStart(12, "0")}`, phone: "01712345678", placedAt: NOW });
  }
  assert.equal(list.length, 10);
  assert.equal(list[0]!.number, "TT-000000000011");
  list = addRecent(list, { number: "TT-000000000005", phone: "01712345678", placedAt: NOW });
  assert.equal(list.filter((o) => o.number === "TT-000000000005").length, 1, "one entry per order");
  assert.deepEqual(
    cleanRecent([
      { number: "TT-000000000001", phone: "01712345678", placedAt: NOW - 91 * DAY },
      { number: "bad", phone: "01712345678", placedAt: NOW },
      { number: "TT-000000000002", phone: "01712345678", placedAt: NOW - DAY },
    ], NOW).map((o) => o.number),
    ["TT-000000000002"],
  );
  assert.deepEqual(cleanRecent("garbage", NOW), []);
});
