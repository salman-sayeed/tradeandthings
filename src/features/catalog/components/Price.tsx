import { formatPrice } from "@/lib/format-price";

/** Current price in red on the left, old price struck through on the right (if any). */
export function Price({ price, oldPrice }: { price: number; oldPrice: number | null }) {
  return (
    <p className="flex items-baseline justify-between gap-2 tabular-nums">
      <span className="text-lg font-semibold text-price">{formatPrice(price)}</span>
      {oldPrice !== null && oldPrice > price ? (
        <s className="text-sm text-text-muted">
          <span className="sr-only">Was </span>
          {formatPrice(oldPrice)}
        </s>
      ) : null}
    </p>
  );
}
