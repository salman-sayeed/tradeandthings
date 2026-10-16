import Link from "next/link";
import { buttonClass, inputClass, labelClass } from "../../components/classes";
import type { StockQuery } from "../schemas";

type Props = { query: StockQuery };

/** Search by SKU or product name, and the switch to the low-stock list (GET form, state in the URL). */
export function StockSearch({ query }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <nav className="flex gap-4 text-sm">
        <Link href="/admin/stock" aria-current={query.view === "search" ? "page" : undefined}
          className={query.view === "search" ? "font-semibold" : "text-accent-text underline"}>Search</Link>
        <Link href="/admin/stock?view=low" aria-current={query.view === "low" ? "page" : undefined}
          className={query.view === "low" ? "font-semibold" : "text-accent-text underline"}>Low stock</Link>
        <Link href="/admin/stock/consignments" className="text-accent-text underline">Consignments</Link>
      </nav>
      {query.view === "search" ? (
        <form method="get" className="flex flex-wrap items-end gap-3">
          <label className={`${labelClass} min-w-0 flex-1`}>
            SKU or product name
            <input name="q" type="search" defaultValue={query.q} maxLength={60} autoFocus className={inputClass} />
          </label>
          <button type="submit" className={buttonClass}>Search</button>
        </form>
      ) : null}
    </div>
  );
}
