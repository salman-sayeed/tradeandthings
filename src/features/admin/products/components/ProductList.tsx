import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import type { ProductRow } from "../server/queries";

type Props = { rows: ProductRow[] };

/** Product rows: columns on wide screens, stacked below 768 px (ADMIN.md section 1). */
export function ProductList({ rows }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">No products found.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {rows.map((p) => (
        <li key={p.id}>
          <Link href={`/admin/products/${p.id}`} className="flex items-start gap-3 py-2">
            {p.thumbUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of the 400 px file
              <img src={p.thumbUrl} alt="" width={48} height={60} loading="lazy" className="aspect-[4/5] w-12 shrink-0 rounded-sm object-cover" />
            ) : (
              <span className="aspect-[4/5] w-12 shrink-0 rounded-sm bg-bg-subtle" />
            )}
            <span className="flex min-w-0 flex-1 flex-wrap gap-x-3 gap-y-1 text-sm md:grid md:grid-cols-[2fr_1fr_1fr_8rem] md:items-center">
              <span className="flex w-full flex-col md:w-auto">
                <span className="text-base font-semibold">{p.name}</span>
                <span className="text-xs text-text-muted">{p.productCode} · {p.sizes.join(", ")}</span>
              </span>
              <span className="text-text-muted">{p.categoryName}</span>
              <span>{formatPrice(p.price)}</span>
              <span className={p.removed ? "text-text-muted" : p.inStock ? "text-success" : "text-warning"}>
                {p.removed ? "Removed" : p.inStock ? "In stock" : "Out of stock"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
