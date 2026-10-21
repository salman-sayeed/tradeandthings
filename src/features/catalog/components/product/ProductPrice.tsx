import { calculateDiscountPercent } from "@/lib/discount";
import { formatPrice } from "@/lib/format-price";

/** Current price (large, red), old price struck through, "Save xx%" (PRODUCT-PAGE.md section 5) */
export function ProductPrice({ price, oldPrice }: { price: number; oldPrice: number | null }) {
  const percent = calculateDiscountPercent(price, oldPrice);
  return (
    <p className="flex flex-wrap items-center gap-3 tabular-nums">
      <span className="text-3xl font-semibold text-price">{formatPrice(price)}</span>
      {percent !== null && oldPrice !== null ? (
        <>
          <s className="text-lg text-text-muted">
            <span className="sr-only">Was </span>
            {formatPrice(oldPrice)}
          </s>
          {/* Dark text on green: white on green fails contrast */}
          <span className="rounded-sm bg-accent px-2 py-0.5 text-sm font-semibold text-on-accent">Save {percent}%</span>
        </>
      ) : null}
    </p>
  );
}
