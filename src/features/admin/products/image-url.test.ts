import { test } from "node:test";
import assert from "node:assert/strict";
import { imageUrlPrefix, isOwnImageUrl, sameUpload, storagePathOf } from "./image-url.ts";

const prefix = imageUrlPrefix("http://127.0.0.1:54321/");
const own = (path: string) => prefix + path;

test("the prefix is the project's public URL for the product-images bucket", () => {
  assert.equal(prefix, "http://127.0.0.1:54321/storage/v1/object/public/product-images/");
});

test("only files from our own bucket are accepted", () => {
  assert.ok(isOwnImageUrl(own("products/0b6c1f9e-1111-4c4c-9a9a-123456789abc/800.webp"), prefix, "800"));
  assert.ok(isOwnImageUrl(own("size-charts/0b6c1f9e-1111-4c4c-9a9a-123456789abc/full.webp"), prefix, "full"));
  assert.ok(isOwnImageUrl(own("content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/hero-desktop.webp"), prefix, "hero-desktop"));
  assert.ok(!isOwnImageUrl(own("content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/logo.webp"), prefix, "card"), "a logo in a card slot");
  assert.ok(isOwnImageUrl(own("content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/hero-desktop-1280.webp"), prefix, "hero-desktop-1280"));
  assert.ok(isOwnImageUrl(own("content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/hero-mobile-720.webp"), prefix, "hero-mobile-720"));
  assert.ok(!isOwnImageUrl(own("content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/hero-desktop-1280.webp"), prefix, "hero-desktop"), "the small width in the full-width slot");
  assert.ok(!isOwnImageUrl(own("content/0b6c1f9e-1111-4c4c-9a9a-123456789abc/banner.webp"), prefix, "logo"), "unknown content name");
  assert.ok(!isOwnImageUrl("https://evil.example/storage/v1/object/public/product-images/products/abcdefgh/800.webp", prefix, "800"), "another host");
  assert.ok(!isOwnImageUrl("http://127.0.0.1:54321/storage/v1/object/public/other-bucket/products/abcdefgh/800.webp", prefix, "800"), "another bucket");
  assert.ok(!isOwnImageUrl(own("products/abcdefgh/800.webp"), prefix, "400"), "the wrong size in a size slot");
  assert.ok(!isOwnImageUrl(own("products/abcdefgh/../../x/800.webp"), prefix, "800"), "path tricks");
  assert.ok(!isOwnImageUrl(own("products/abcdefgh/800.png"), prefix, "800"), "not WebP");
});

test("the three sizes must come from one upload, and paths are read for deletion", () => {
  assert.ok(sameUpload(own("products/abcdefgh/400.webp"), own("products/abcdefgh/800.webp"), own("products/abcdefgh/1200.webp")));
  assert.ok(!sameUpload(own("products/abcdefgh/400.webp"), own("products/zzzzzzzz/800.webp")));
  assert.equal(storagePathOf(own("products/abcdefgh/400.webp"), prefix), "products/abcdefgh/400.webp");
  assert.equal(storagePathOf("https://placehold.co/400x500", prefix), null);
});
