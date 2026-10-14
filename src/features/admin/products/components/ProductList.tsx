import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import type { ProductRow } from "../server/queries";

type Props = { rows: ProductRow[] };

/** Product rows: a table on wide screens, stacked rows below 768 px (ADMIN.md section 1). */
export function ProductList({ rows }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">No products found.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {rows.map((p) => (
        <li key={p.id}>
          <Link href={`/admin/products/${p.id}`} className="grid grid-cols-[48px_1fr] gap-3 py-2 md:grid-cols-[48px_2fr_1fr_1fr_auto] md:items-center">
            {p.thumbUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of the 400 px file
              <img src={p.thumbUrl} alt="" width={48} height={60} loading="lazy" className="aspect-[4/5] w-12 rounded-sm object-cover" />
            ) : (
              <span className="aspect-[4/5] w-12 rounded-sm bg-bg-subtle" />
            )}
            <span className="flex flex-col">
              <span className="font-semibold">{p.name}</span>
              <span className="text-xs text-text-muted">{p.productCode} · {p.sizes.join(", ")}</span>
            </span>
            <span className="col-start-2 text-sm text-text-muted md:col-start-auto">{p.categoryName}</span>
            <span className="col-start-2 text-sm md:col-start-auto">{formatPrice(p.price)}</span>
            <span className={`col-start-2 text-sm md:col-start-auto ${p.inStock ? "text-success" : "text-warning"}`}>
              {p.removed ? "Removed" : p.inStock ? "In stock" : "Out of stock"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
