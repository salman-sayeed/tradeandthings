import type { SortKey } from "../../schemas";
import { SectionSearch } from "./SectionSearch";
import { SortSelect } from "./SortSelect";

type ListingToolbarProps = {
  /** null while the first filtered page loads */
  total: number | null;
  sort: SortKey;
  onSort: (sort: SortKey) => void;
  searchIn: string | null;
  q: string;
  onSearch: (q: string) => void;
};

/** Desktop toolbar above the grid: count on the left, Sort by then Search on the right (section 3) */
export function ListingToolbar({ total, sort, onSort, searchIn, q, onSearch }: ListingToolbarProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <p className="flex min-h-11 items-center text-sm text-text-muted">
        {total === null ? "Loading products" : `${total} ${total === 1 ? "product" : "products"}`}
      </p>
      <div className="flex items-start gap-3">
        <SortSelect value={sort} onChange={onSort} />
        {searchIn ? (
          <div className="w-64">
            <SectionSearch categoryName={searchIn} value={q} onSubmit={onSearch} />
          </div>
        ) : null}
      </div>
    </div>
  );
}
