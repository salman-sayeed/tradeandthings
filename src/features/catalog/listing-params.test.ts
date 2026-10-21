import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PARAMS,
  correctPriceRange,
  countActiveFilters,
  isDefaultListing,
  parseListingParams,
  serializeListingParams,
} from "./listing-params.ts";

const parse = (qs: string) => parseListingParams(new URLSearchParams(qs));

test("no parameters give the defaults", () => {
  assert.deepEqual(parse(""), DEFAULT_PARAMS);
  assert.equal(isDefaultListing(parse("")), true);
});

test("parses every documented parameter", () => {
  const p = parse("stock=in&min=500&max=1500&sub=polo-tshirt,formal-shirt&f_style=striped-polo&size=m,L&sort=price_asc&q=%20polo%20&page=2");
  assert.deepEqual(p, {
    stock: ["in"],
    min: 500,
    max: 1500,
    sub: ["formal-shirt", "polo-tshirt"],
    filters: { style: ["striped-polo"] },
    size: ["l", "m"],
    sort: "price_asc",
    q: "polo",
    page: 2,
  });
});

test("invalid values fall back to defaults and unknown parameters are ignored", () => {
  const p = parse("stock=maybe&min=abc&max=-5&sub=Bad Slug,ok&size=toolong&sort=random&q=a&page=0&utm_source=fb&f_Bad=x");
  assert.deepEqual(p, { ...DEFAULT_PARAMS, sub: ["ok"] });
});

test("min above max drops the price range", () => {
  const p = parse("min=2000&max=1000");
  assert.equal(p.min, null);
  assert.equal(p.max, null);
});

test("page is capped", () => {
  assert.equal(parse("page=999").page, 1);
  assert.equal(parse("page=100").page, 100);
});

test("serialize leaves defaults out, sorts values, and round-trips", () => {
  assert.equal(serializeListingParams(DEFAULT_PARAMS), "");
  const qs = "stock=in&min=500&sub=a,b&f_origin=indian&f_style=classic,striped&size=l,m&sort=popular&q=polo+shirt&page=3";
  const p = parse("page=3&q=polo shirt&size=m,l&f_style=striped,classic&f_origin=indian&sort=popular&sub=b,a&min=500&stock=in");
  assert.equal(serializeListingParams(p), qs);
  assert.deepEqual(parse(qs), p);
});

test("both stock boxes mean all products", () => {
  const p = parse("stock=in,out");
  assert.equal(serializeListingParams(p), "");
  assert.equal(countActiveFilters(p), 0);
});

test("active filter count: one per value, price once, search and sort not counted", () => {
  assert.equal(countActiveFilters(parse("stock=in&min=1&max=9&sub=a,b&f_style=x&size=m&q=polo&sort=price_asc")), 6);
});

test("price inputs are corrected: rounded, clamped, swapped, bounds mean no limit", () => {
  const bounds = { min: 500, max: 5000 };
  assert.deepEqual(correctPriceRange(3000, 1000.4, bounds), { min: 1000, max: 3000 });
  assert.deepEqual(correctPriceRange(100, 9000, bounds), { min: null, max: null });
  assert.deepEqual(correctPriceRange(Number.NaN, 2500, bounds), { min: null, max: 2500 });
});
