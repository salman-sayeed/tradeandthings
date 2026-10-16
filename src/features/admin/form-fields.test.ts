import { test } from "node:test";
import assert from "node:assert/strict";
import { checkbox, optionalInt, optionalText, slug } from "./form-fields.ts";

test("form checkboxes, empty numbers and empty text", () => {
  assert.equal(checkbox.parse("on"), true);
  assert.equal(checkbox.parse(undefined), false);
  assert.equal(optionalInt(1, 10).parse(""), null);
  assert.equal(optionalInt(1, 10).parse("7"), 7);
  assert.ok(!optionalInt(1, 10).safeParse("0").success);
  assert.ok(!optionalInt(1, 10).safeParse("2.5").success);
  assert.equal(optionalText(10).parse("   "), null);
});

test("slugs follow the database rule", () => {
  assert.equal(slug.parse(" Formal-Shirt "), "formal-shirt");
  assert.ok(!slug.safeParse("formal--shirt").success);
  assert.ok(!slug.safeParse("-shirt").success);
});
