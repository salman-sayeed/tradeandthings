import { PageHeader } from "@/features/admin/components/PageHeader";
import { Pager } from "@/features/admin/components/Pager";
import { StockSearch } from "@/features/admin/stock/components/StockSearch";
import { VariantList } from "@/features/admin/stock/components/VariantList";
import { stockQuerySchema } from "@/features/admin/stock/schemas";
import { listLowStock, PAGE_SIZE, searchVariants } from "@/features/admin/stock/server/queries";
import { requireStaff } from "@/features/admin/server/session";

export const metadata = { title: "Stock" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdminStockPage({ searchParams }: Props) {
  await requireStaff();
  const query = stockQuerySchema.parse(await searchParams);
  const low = query.view === "low";
  const { rows, total, threshold } = low
    ? await listLowStock(query.page)
    : { ...(await searchVariants(query)), threshold: undefined };
  const href = (page: number) =>
    `?${new URLSearchParams(low ? { view: "low", page: String(page) } : { q: query.q, page: String(page) })}`;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Stock" back={{ href: "/admin", label: "Dashboard" }} />
      <StockSearch query={query} />
      {low ? <p className="text-sm text-text-muted">{total} size(s) at or below {threshold} in stock</p> : null}
      {!low && query.q ? <p className="text-sm text-text-muted">{total} size(s)</p> : null}
      <VariantList
        rows={rows}
        threshold={threshold}
        empty={low ? "Nothing is low on stock." : query.q ? "No sizes match." : "Search a SKU or product name."}
      />
      <Pager page={query.page} total={total} pageSize={PAGE_SIZE} href={href} />
    </div>
  );
}
