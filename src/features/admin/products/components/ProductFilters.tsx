import type { ListQuery } from "../schemas";
import type { CategoryOption } from "../server/queries";
import { inputClass, labelClass } from "./classes";

type Props = { query: ListQuery; categories: CategoryOption[] };

/** Search and filters live in the URL (GET form), so a filtered list can be shared or reloaded. */
export function ProductFilters({ query, categories }: Props) {
  const tops = categories.filter((c) => c.parentId === null);
  return (
    <form method="get" className="flex flex-wrap items-end gap-3">
      <label className={`${labelClass} min-w-0 flex-1`}>
        Search name or SKU
        <input name="q" type="search" defaultValue={query.q} maxLength={60} className={inputClass} />
      </label>
      <label className={labelClass}>
        Category
        <select name="category" defaultValue={query.category ?? ""} className={inputClass}>
          <option value="">All</option>
          {tops.map((top) => (
            <optgroup key={top.id} label={top.name}>
              <option value={top.id}>All {top.name}</option>
              {categories.filter((c) => c.parentId === top.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Status
        <select name="status" defaultValue={query.status} className={inputClass}>
          <option value="active">Active</option>
          <option value="removed">Removed</option>
        </select>
      </label>
      <button type="submit" className="rounded-sm border border-border px-4 py-2">Filter</button>
    </form>
  );
}
