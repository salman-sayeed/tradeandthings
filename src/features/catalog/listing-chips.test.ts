import { test } from "node:test";
import assert from "node:assert/strict";
import { buildChips } from "./listing-chips.ts";
import { parseListingParams } from "./listing-params.ts";
import type { OptionGroup } from "./types.ts";

const groups: OptionGroup[] = [
  { param: "f_style", title: "Style", sections: [{ heading: null, options: [{ value: "striped-polo", label: "Striped Polo" }] }] },
  { param: "size", title: "Size", sections: [{ heading: null, options: [{ value: "m", label: "M" }] }] },
];

test("one chip per value with readable labels; removing a chip drops only that value", () => {
  const params = parseListingParams(new URLSearchParams("stock=in&min=500&max=1500&f_style=striped-polo&size=m,l&q=polo&page=3"));
  const chips = buildChips(params, groups);
  assert.deepEqual(
    chips.map((c) => c.label),
    ["Stock: In stock", "Price: ৳500 – ৳1,500", "Style: Striped Polo", "Size: L", "Size: M", "Search: polo"],
  );
  const sizeM = chips.find((c) => c.key === "size:m")!;
  assert.deepEqual(sizeM.without.size, ["l"]);
  assert.equal(sizeM.without.page, 1);
  assert.deepEqual(chips.find((c) => c.key === "f_style:striped-polo")!.without.filters, {});
});

test("open-ended price ranges", () => {
  const only = (qs: string) => buildChips(parseListingParams(new URLSearchParams(qs)), [])[0]!.label;
  assert.equal(only("min=500"), "Price: from ৳500");
  assert.equal(only("max=900"), "Price: up to ৳900");
});
