import { calculateDiscountPercent } from "@/lib/discount";

/** "30% OFF" eyebrow label. Renders nothing without a real discount. */
export function DiscountBadge({ price, oldPrice }: { price: number; oldPrice: number | null }) {
  const percent = calculateDiscountPercent(price, oldPrice);
  if (percent === null) return null;
  return (
    <span className="rounded-sm bg-price px-2 py-0.5 text-xs font-semibold text-on-price">{percent}% OFF</span>
  );
}
