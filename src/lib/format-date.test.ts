import { test } from "node:test";
import assert from "node:assert/strict";
import { formatRelative } from "./format-date.ts";

test("relative times in admin lists", () => {
  const now = Date.parse("2026-10-22T12:00:00+06:00");
  assert.equal(formatRelative("2026-10-22T11:59:40+06:00", now), "just now");
  assert.equal(formatRelative("2026-10-22T11:48:00+06:00", now), "12 min ago");
  assert.equal(formatRelative("2026-10-22T09:00:00+06:00", now), "3 h ago");
  assert.equal(formatRelative("2026-10-21T08:00:00+06:00", now), "yesterday");
  assert.equal(formatRelative("2026-10-15T08:00:00+06:00", now), "15 Oct 2026");
});
