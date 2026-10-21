"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import type { SortKey } from "../../schemas";
import { SortSelect } from "./SortSelect";

type MobileFilterBarProps = {
  activeCount: number;
  onOpenFilters: () => void;
  sort: SortKey;
  onSort: (sort: SortKey) => void;
  /** null hides the search icon (search page) */
  searchIn: string | null;
  searchOpen: boolean;
  onToggleSearch: () => void;
};

/** Below 1024 px: [Filters (2)] [Sort by] [search], sticky under the navbar (section 8) */
export function MobileFilterBar(props: MobileFilterBarProps) {
  const { activeCount, onOpenFilters, sort, onSort, searchIn, searchOpen, onToggleSearch } = props;
  return (
    <div className="flex items-center gap-2 py-2">
      <button
        type="button"
        onClick={onOpenFilters}
        className="flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold hover:border-text"
      >
        <SlidersHorizontal aria-hidden size={16} />
        Filters{activeCount > 0 ? ` (${activeCount})` : ""}
      </button>
      <div className="min-w-0 flex-1 [&_select]:w-full">
        <SortSelect value={sort} onChange={onSort} compact />
      </div>
      {searchIn ? (
        <button
          type="button"
          onClick={onToggleSearch}
          aria-expanded={searchOpen}
          aria-label={`Search in ${searchIn}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-md border border-border hover:border-text"
        >
          <Search aria-hidden size={18} />
        </button>
      ) : null}
    </div>
  );
}
