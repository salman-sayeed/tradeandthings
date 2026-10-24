import { test } from "node:test";
import assert from "node:assert/strict";
import { clampFocal, focalToObjectPosition } from "./focal-point.ts";

test("a focal point maps to object-position percentages", () => {
  assert.equal(focalToObjectPosition({ x: 50, y: 50 }), "50% 50%");
  assert.equal(focalToObjectPosition({ x: 30, y: 20 }), "30% 20%");
  assert.equal(focalToObjectPosition({ x: 0, y: 100 }), "0% 100%");
});

test("values are clamped to 0-100 and rounded; non-numbers fall back to the centre", () => {
  assert.equal(focalToObjectPosition({ x: -5, y: 140 }), "0% 100%");
  assert.equal(focalToObjectPosition({ x: 33.6, y: 12.4 }), "34% 12%");
  assert.equal(clampFocal(Number.NaN), 50);
  assert.equal(clampFocal(Number("")), 0, "an empty field is 0, the form fields are required");
});
