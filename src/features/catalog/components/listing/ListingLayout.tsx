"use client";

import { useEffect, useMemo, useState } from "react";
import { buildChips } from "../../listing-chips";
import { clearFilters, countActiveFilters, DEFAULT_PARAMS, serializeListingParams, type ListingParams } from "../../listing-params";
import type { ListingData, OptionGroup } from "../../types";
import { ActiveFilters } from "./filters/ActiveFilters";
import { FilterSheet } from "./filters/FilterSheet";
import { FilterSidebar } from "./filters/FilterSidebar";
import { ListingToolbar } from "./ListingToolbar";
import { MobileFilterBar } from "./MobileFilterBar";
import { ProductResults } from "./ProductResults";
import { SearchHeader } from "./SearchHeader";
import { SectionSearch } from "./SectionSearch";
import { useListing } from "./useListing";

type ListingLayoutProps = {
  data: ListingData;
  /** From the URL; absent in the cached HTML (first 12, newest, no filters) */
  urlParams?: ListingParams;
};

/**
 * Filter sidebar + results from 1024 px; below it a sticky Filters | Sort | Search bar and
 * a bottom sheet (sections 3 and 8). Filters apply at once on desktop, on Apply on mobile.
 */
export function ListingLayout({ data, urlParams = DEFAULT_PARAMS }: ListingLayoutProps) {
  const { params, results, apply, loadMore, retry } = useListing(data, urlParams);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(Boolean(urlParams.q));
  const isSearchPage = data.scope === null;

  const sizeGroup = results.sizeGroup;
  const groups = useMemo(
    () => [data.categoryGroup, ...data.ownGroups, sizeGroup].filter((g): g is OptionGroup => g !== null),
    [data.categoryGroup, data.ownGroups, sizeGroup],
  );
  // The search page's query is the page itself, not a removable chip
  const chips = buildChips(isSearchPage ? { ...params, q: "" } : params, groups);
  const clearAll = () => apply(isSearchPage ? { ...clearFilters(params), q: params.q } : clearFilters(params));
  const filtered = countActiveFilters(params) > 0 || (!isSearchPage && params.q !== "");
  const total = results.status === "loading" ? null : results.total;

  // Only the base URL is indexed: filtered versions get noindex (the canonical is set by the page)
  const hasParams = serializeListingParams(params) !== "";
  useEffect(() => {
    if (!hasParams) return;
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, follow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [hasParams]);

  const emptyText = isSearchPage
    ? params.q ? `No products found for "${params.q}"` : "Type a product name or SKU in the search box."
    : "No products in this category yet.";
  const emptyLink = isSearchPage ? { href: "/", label: "Browse the categories" } : { href: "/", label: "Back to Home" };

  return (
    <>
      {isSearchPage ? <SearchHeader q={params.q} breadcrumbs={data.breadcrumbs} /> : null}

      <div className="sticky top-[var(--navbar-h)] z-[var(--z-floating)] -mx-[var(--gutter)] border-b border-border bg-bg px-[var(--gutter)] lg:hidden">
        <MobileFilterBar
          activeCount={countActiveFilters(params)}
          onOpenFilters={() => setSheetOpen(true)}
          sort={params.sort}
          onSort={(sort) => apply({ ...params, sort })}
          searchIn={data.searchIn}
          searchOpen={searchOpen}
          onToggleSearch={() => setSearchOpen(!searchOpen)}
        />
        {searchOpen && data.searchIn ? (
          <SectionSearch
            categoryName={data.searchIn}
            value={params.q}
            onSubmit={(q) => apply({ ...params, q })}
            onClose={() => setSearchOpen(false)}
            autoFocus={!urlParams.q}
          />
        ) : null}
        {chips.length ? (
          <div className="pb-2">
            <ActiveFilters chips={chips} onChange={apply} onClearAll={clearAll} scroll />
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex gap-8 lg:mt-6">
        <aside
          aria-label="Filters"
          className="sticky top-[calc(var(--navbar-h)+16px)] hidden max-h-[calc(100dvh-var(--navbar-h)-32px)] w-[260px] shrink-0 self-start overflow-y-auto pr-1 lg:block"
        >
          <FilterSidebar
            data={data}
            sizeGroup={sizeGroup}
            params={params}
            onChange={apply}
            onClearAll={clearAll}
            showHeading
          />
        </aside>

        <div className="min-w-0 flex-1">
          <div className="hidden flex-col gap-3 pb-4 lg:flex">
            <ListingToolbar
              total={total}
              sort={params.sort}
              onSort={(sort) => apply({ ...params, sort })}
              searchIn={data.searchIn}
              q={params.q}
              onSearch={(q) => apply({ ...params, q })}
            />
            <ActiveFilters chips={chips} onChange={apply} onClearAll={clearAll} scroll={false} />
          </div>
          <p className="pb-3 text-sm text-text-muted lg:hidden">
            {total === null ? "Loading products" : `${total} ${total === 1 ? "product" : "products"}`}
          </p>
          <ProductResults
            results={results}
            filtered={filtered}
            emptyText={emptyText}
            emptyLink={emptyLink}
            onLoadMore={loadMore}
            onRetry={retry}
            onClearAll={clearAll}
          />
        </div>
      </div>

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        data={data}
        sizeGroup={sizeGroup}
        params={params}
        onApply={apply}
      />
    </>
  );
}
