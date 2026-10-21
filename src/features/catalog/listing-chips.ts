import { formatPrice } from "../../lib/format-price.ts";
import { effectiveStock, groupValues, withGroupValues, type ListingParams } from "./listing-params.ts";
import type { OptionGroup } from "./types.ts";

export type FilterChip = { key: string; label: string; without: ListingParams };

/** One chip per selected value, in sidebar order (CATEGORY-LISTING.md section 7) */
export function buildChips(params: ListingParams, groups: OptionGroup[]): FilterChip[] {
  const chips: FilterChip[] = [];
  const stock = effectiveStock(params.stock);
  if (stock) {
    chips.push({ key: "stock", label: `Stock: ${stock === "in" ? "In stock" : "Out of stock"}`, without: { ...params, stock: [] } });
  }
  if (params.min !== null || params.max !== null) {
    const label =
      params.min !== null && params.max !== null
        ? `${formatPrice(params.min)} – ${formatPrice(params.max)}`
        : params.min !== null
          ? `from ${formatPrice(params.min)}`
          : `up to ${formatPrice(params.max!)}`;
    chips.push({ key: "price", label: `Price: ${label}`, without: { ...params, min: null, max: null } });
  }
  for (const group of groups) {
    const values = groupValues(params, group.param);
    const labels = new Map(group.sections.flatMap((s) => s.options).map((o) => [o.value, o.label]));
    for (const value of values) {
      chips.push({
        key: `${group.param}:${value}`,
        label: `${group.param === "sub" ? "Category" : group.title}: ${labels.get(value) ?? value.toUpperCase()}`,
        without: withGroupValues(params, group.param, values.filter((v) => v !== value)),
      });
    }
  }
  if (params.q) chips.push({ key: "q", label: `Search: ${params.q}`, without: { ...params, q: "" } });
  return chips.map((chip) => ({ ...chip, without: { ...chip.without, page: 1 } }));
}
