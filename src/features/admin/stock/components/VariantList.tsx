import Link from "next/link";
import type { VariantRow } from "../server/queries";

type Props = { rows: VariantRow[]; empty: string; threshold?: number };

/** One row per size: SKU, product, size, stock. Opens the stock page of that size. */
export function VariantList({ rows, empty, threshold }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {rows.map((v) => (
        <li key={v.id}>
          <Link href={`/admin/stock/${v.id}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2 text-sm md:grid md:grid-cols-[12rem_1fr_4rem_6rem]">
            <span className="font-mono text-xs">{v.sku}</span>
            <span className="min-w-0 flex-1 font-semibold">{v.productName}</span>
            <span>Size {v.sizeLabel}</span>
            <span className={v.stock === 0 ? "text-warning" : threshold !== undefined && v.stock <= threshold ? "text-warning" : ""}>
              {v.stock} in stock{v.active ? "" : " (off)"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
