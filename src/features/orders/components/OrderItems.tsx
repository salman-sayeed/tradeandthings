import { formatPrice } from "@/lib/format-price";
import type { OrderItemView } from "../types";

export type OrderItemsProps = { items: OrderItemView[] };

/** Ordered lines, locked: the copy saved on the order (TRACK-ORDER.md section 6). */
export function OrderItems({ items }: OrderItemsProps) {
  const count = items.reduce((n, i) => n + i.qty, 0);
  return (
    <section aria-labelledby="items-title">
      <div className="flex items-baseline justify-between">
        <h2 id="items-title" className="text-xl font-semibold">Products</h2>
        <span className="text-sm text-text-muted">{count} {count === 1 ? "item" : "items"}</span>
      </div>
      <ul>
        {items.map((item) => (
          <li key={item.sku} className="flex gap-3 border-b border-border py-4 last:border-b-0">
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.imageUrl} alt="" width={64} height={80} className="aspect-[4/5] w-16 shrink-0 rounded-sm bg-bg-subtle object-cover" />
            ) : (
              <span className="block aspect-[4/5] w-16 shrink-0 rounded-sm bg-bg-subtle" />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="line-clamp-2 text-sm font-medium">{item.name}</p>
              {item.sizeLabel !== "OS" ? <p className="text-xs text-text-muted">Size: {item.sizeLabel}</p> : null}
              <p className="flex justify-between text-sm tabular-nums">
                <span>{formatPrice(item.unitPrice)} × {item.qty}</span>
                <span className="font-semibold">{formatPrice(item.lineTotal)}</span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
