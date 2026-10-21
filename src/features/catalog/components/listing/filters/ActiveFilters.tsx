"use client";

import { X } from "lucide-react";
import type { FilterChip } from "../../../listing-chips";
import type { ListingParams } from "../../../listing-params";

type ActiveFiltersProps = {
  chips: FilterChip[];
  onChange: (params: ListingParams) => void;
  onClearAll: () => void;
  /** Mobile: one horizontally scrolling row */
  scroll: boolean;
};

/** One chip per selected value with an x, then Clear all. Hidden when nothing is active (section 7). */
export function ActiveFilters({ chips, onChange, onClearAll, scroll }: ActiveFiltersProps) {
  if (!chips.length) return null;
  return (
    <ul
      aria-label="Active filters"
      className={`flex items-center gap-2 ${scroll ? "-mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)] [scrollbar-width:none]" : "flex-wrap"}`}
    >
      {chips.map((chip) => (
        <li key={chip.key} className="shrink-0">
          <button
            type="button"
            onClick={() => onChange(chip.without)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" || e.key === "Delete") onChange(chip.without);
            }}
            aria-label={`Remove filter ${chip.label}`}
            className="flex min-h-9 items-center gap-1 whitespace-nowrap rounded-full border border-border bg-bg-subtle py-1 pl-3 pr-2 text-sm hover:border-text max-lg:min-h-11"
          >
            {chip.label}
            <X aria-hidden size={14} />
          </button>
        </li>
      ))}
      <li className="shrink-0">
        <button type="button" onClick={onClearAll} className="min-h-11 whitespace-nowrap px-1 text-sm text-accent-text underline hover:text-primary">
          Clear all
        </button>
      </li>
    </ul>
  );
}
