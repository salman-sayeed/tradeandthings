"use client";

import type { ListingParams } from "../../../listing-params";
import { Checkbox } from "./Checkbox";
import { FilterGroup } from "./FilterGroup";

type StockFilterProps = {
  value: ListingParams["stock"];
  onChange: (value: ListingParams["stock"]) => void;
};

const OPTIONS = [
  { value: "in", label: "In stock" },
  { value: "out", label: "Out of stock" },
] as const;

/** Two checkboxes; none or both ticked means all products (section 4.1) */
export function StockFilter({ value, onChange }: StockFilterProps) {
  return (
    <FilterGroup title="Stock" active={value.length > 0} onClear={() => onChange([])}>
      {OPTIONS.map((o) => (
        <Checkbox
          key={o.value}
          label={o.label}
          checked={value.includes(o.value)}
          onChange={(checked) => onChange(checked ? [...value, o.value].sort() : value.filter((v) => v !== o.value))}
        />
      ))}
    </FilterGroup>
  );
}
