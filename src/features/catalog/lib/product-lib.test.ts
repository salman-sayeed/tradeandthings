import { test } from "node:test";
import assert from "node:assert/strict";
import { buildProductJsonLd } from "./buildProductJsonLd.ts";
import { buildWhatsAppLink } from "./buildWhatsAppLink.ts";
import { parseDescription, plainSummary } from "./parseDescription.ts";

const order = {
  number: "8801700000000",
  shopName: "Trade & Things",
  productName: "Polo T-Shirt - Green",
  size: "M",
  quantity: 2,
  price: 1250,
  sku: "MN-PLO-101-GRN-M",
  url: "https://tradeandthings.com/product/polo-t-shirt-green",
  available: true,
};
const message = (link: string) => decodeURIComponent(new URL(link).searchParams.get("text") ?? "");

test("WhatsApp message: every line, real line breaks, no padding", () => {
  const link = buildWhatsAppLink(order);
  assert.ok(link.startsWith("https://wa.me/8801700000000?text="));
  assert.equal(
    new URL(link).searchParams.get("text"),
    [
      "Hello Trade & Things, I'm interested in:",
      "Product: Polo T-Shirt - Green",
      "Size: M",
      "Quantity: 2",
      "Price: ৳1,250",
      "SKU: MN-PLO-101-GRN-M",
      "Link: https://tradeandthings.com/product/polo-t-shirt-green",
    ].join("\n"),
  );
  assert.ok(!link.includes(" "), "URL-encoded");
});

test("WhatsApp message: no Size line without sizes; restock wording when out of stock", () => {
  assert.ok(!message(buildWhatsAppLink({ ...order, size: null })).includes("Size:"));
  const restock = new URL(buildWhatsAppLink({ ...order, available: false })).searchParams.get("text")!;
  assert.equal(restock.split("\n")[0], "Hello Trade & Things, is this item available again?");
  assert.ok(!restock.includes("Quantity"));
  assert.ok(restock.includes("SKU: MN-PLO-101-GRN-M"));
  const upcoming = new URL(buildWhatsAppLink({ ...order, available: false, upcoming: true })).searchParams.get("text")!;
  assert.equal(upcoming.split("\n")[0], "Hello Trade & Things, when will this upcoming item be available?");
  assert.ok(!upcoming.includes("Price"));
});

test("description: paragraphs on blank lines, '- ' bullets, nothing else", () => {
  assert.deepEqual(parseDescription("Soft cotton.\nBreathable.\n\n- One\n- Two\n\n<b>Bold</b>"), [
    { kind: "paragraph", lines: ["Soft cotton.", "Breathable."] },
    { kind: "list", items: ["One", "Two"] },
    { kind: "paragraph", lines: ["<b>Bold</b>"] },
  ]);
  assert.deepEqual(parseDescription(null), []);
  assert.deepEqual(parseDescription("  \n\n "), []);
});

test("plain summary cuts on a word", () => {
  assert.equal(plainSummary("- one\n- two", 155), "one two");
  assert.equal(plainSummary("aaaa bbbb cccc dddd", 12), "aaaa bbbb…");
});

test("product JSON-LD: offer in BDT, availability, optional brand", () => {
  const ld = buildProductJsonLd({
    name: "Polo",
    images: ["1", "2", "3", "4", "5", "6"],
    description: null,
    productCode: "MN-PLO-101-GRN",
    brand: null,
    price: 1250,
    inStock: false,
    url: "https://x/product/polo",
  });
  assert.equal(ld.image?.length, 5);
  assert.equal("brand" in ld, false);
  assert.equal("description" in ld, false);
  assert.equal(ld.offers?.priceCurrency, "BDT");
  assert.equal(ld.offers?.availability, "https://schema.org/OutOfStock");
  assert.equal(ld.sku, "MN-PLO-101-GRN");
});

test("product JSON-LD: an upcoming product with a hidden price has no offer", () => {
  const ld = buildProductJsonLd({
    name: "Polo", images: [], description: null, productCode: "MN-PLO-101-GRN", brand: null,
    price: 1250, inStock: false, priceHidden: true, url: "https://x/product/polo",
  });
  assert.equal("offers" in ld, false);
});
