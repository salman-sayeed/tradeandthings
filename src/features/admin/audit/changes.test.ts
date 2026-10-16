import { test } from "node:test";
import assert from "node:assert/strict";
import { changedFields } from "./changes.ts";

test("an update lists only the fields that changed, without timestamps", () => {
  assert.deepEqual(
    changedFields({ id: 1, charge: 100, name: "Inside", updated_at: "a" }, { id: 1, charge: 120, name: "Inside", updated_at: "b" }),
    [{ field: "charge", before: "100", after: "120" }],
  );
});

test("inserts and deletes list every field; objects are shown as JSON", () => {
  assert.deepEqual(changedFields(null, { code: "EID", value: { a: 1 } }), [
    { field: "code", before: null, after: "EID" },
    { field: "value", before: null, after: '{"a":1}' },
  ]);
  assert.deepEqual(changedFields({ id: 3 }, null), [{ field: "id", before: "3", after: null }]);
  assert.deepEqual(changedFields(null, null), []);
});
