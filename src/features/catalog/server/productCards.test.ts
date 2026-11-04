import { test } from "node:test";
import assert from "node:assert/strict";
import { toProductCardData } from "./productCards.ts";

const row = {
  id: 7,
  slug: "polo-t-shirt-navy",
  name: "Polo T-Shirt - Navy",
  price: 1250,
  old_price: 1800,
  in_stock: true,
  upcoming: false,
  show_price: true,
  variants: [
    { id: 22, sku: "MN-PNJ-101-RED-L", sort_order: 3 },
    { id: 21, sku: "MN-PNJ-101-RED-M", sort_order: 1 },
  ],
  product_images: [
    { position: 2, url_400: "b4", url_800: "b8", url_1200: "b12", blur_data_url: null, alt: "back" },
    { position: 1, url_400: "a4", url_800: "a8", url_1200: "a12", blur_data_url: null, alt: "front" },
  ],
};

test("maps a row to the card contract: first variant by sort order, image 1 main, image 2 hover", () => {
  const card = toProductCardData(row)!;
  assert.equal(card.id, "7");
  assert.equal(card.defaultVariantId, "21");
  assert.equal(card.defaultSku, "MN-PNJ-101-RED-M");
  assert.equal(card.hasOptions, true);
  assert.equal(card.image.src400, "a4");
  assert.equal(card.image.alt, "Polo T-Shirt - Navy");
  assert.deepEqual(card.hoverImage, { src800: "b8", alt: "back" });
  assert.equal(card.oldPrice, 1800);
});

test("one variant has no options; no images gives an empty image; no variants drops the product", () => {
  const single = toProductCardData({ ...row, variants: [{ id: 5, sku: "MN-PNJ-102-BLK-OS", sort_order: 0 }], product_images: [] })!;
  assert.equal(single.hasOptions, false);
  assert.equal(single.image.src400, "");
  assert.equal(single.hoverImage, undefined);
  assert.equal(toProductCardData({ ...row, variants: [] }), null);
});

test("upcoming: never in stock, price hidden only when the admin hides it", () => {
  const normal = toProductCardData(row)!;
  assert.equal(normal.upcoming, false);
  assert.equal(normal.priceHidden, false);
  const upcoming = toProductCardData({ ...row, upcoming: true })!;
  assert.equal(upcoming.inStock, false);
  assert.equal(upcoming.upcoming, true);
  assert.equal(upcoming.priceHidden, false);
  assert.equal(toProductCardData({ ...row, upcoming: true, show_price: false })!.priceHidden, true);
  // show_price is ignored for a product that is not upcoming
  assert.equal(toProductCardData({ ...row, show_price: false })!.priceHidden, false);
});
