"use client";

import { countActiveFilters, groupValues, withGroupValues, type ListingParams } from "../../../listing-params";
import type { ListingData, OptionGroup } from "../../../types";
import { OptionFilter } from "./OptionFilter";
import { PriceFilter } from "./PriceFilter";
import { StockFilter } from "./StockFilter";

type FilterSidebarProps = {
  data: ListingData;
  /** Live size options (they follow the other filters) */
  sizeGroup: OptionGroup | null;
  params: ListingParams;
  onChange: (params: ListingParams) => void;
  onClearAll: () => void;
  /** "Filters  Clear all" heading; the mobile sheet has its own */
  showHeading: boolean;
};

/**
 * Every filter group in order: Stock, Price, Categories or the category's own groups, Size
 * (section 4). The same content sits in the desktop sidebar and the mobile sheet.
 */
export function FilterSidebar({ data, sizeGroup, params, onChange, onClearAll, showHeading }: FilterSidebarProps) {
  const groups = [data.categoryGroup, ...data.ownGroups, sizeGroup].filter((g): g is OptionGroup => g !== null);
  return (
    <div>
      {showHeading ? (
        <div className="flex min-h-11 items-center justify-between border-b border-border">
          <h2 className="text-base font-semibold">Filters</h2>
          {countActiveFilters(params) > 0 ? (
            <button type="button" onClick={onClearAll} className="min-h-11 text-sm text-accent-text underline hover:text-primary">
              Clear all
            </button>
          ) : null}
        </div>
      ) : null}
      <StockFilter value={params.stock} onChange={(stock) => onChange({ ...params, stock })} />
      {data.priceBounds ? (
        <PriceFilter
          bounds={data.priceBounds}
          min={params.min}
          max={params.max}
          onChange={(range) => onChange({ ...params, ...range })}
        />
      ) : null}
      {groups.map((group) => (
        <OptionFilter
          key={group.param}
          group={group}
          values={groupValues(params, group.param)}
          onChange={(values) => onChange(withGroupValues(params, group.param, values))}
        />
      ))}
    </div>
  );
}
