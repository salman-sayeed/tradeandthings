import { test } from "node:test";
import assert from "node:assert/strict";
import { nextStyleNumber, productCode, SKU_FORMAT, variantSkus } from "./sku.ts";

test("variant SKUs follow CC-SSS-NNN-COL-SIZE", () => {
  const skus = variantSkus({ topCode: "MN", subCode: "PNJ", styleNumber: 101, colourCode: "RED", sizes: ["M", "XL"] });
  assert.deepEqual(skus, ["MN-PNJ-101-RED-M", "MN-PNJ-101-RED-XL"]);
  for (const sku of skus) assert.match(sku, SKU_FORMAT);
});

test("a category with no subcategories uses GEN", () => {
  assert.equal(productCode({ topCode: "JW", subCode: null, styleNumber: 101, colourCode: "GLD" }), "JW-GEN-101-GLD");
});

test("style numbers start at 101 and grow past 999 without padding", () => {
  assert.equal(nextStyleNumber(null), 101);
  assert.equal(nextStyleNumber(120), 121);
  assert.match(variantSkus({ topCode: "FT", subCode: "MFS", styleNumber: 1000, colourCode: "BLK", sizes: ["42"] })[0]!, SKU_FORMAT);
});
