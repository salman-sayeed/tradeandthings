/** Rounded discount percent, or null when there is no real discount (PRODUCT-CARD.md section 3). */
export function calculateDiscountPercent(price: number, oldPrice: number | null): number | null {
  if (oldPrice === null || oldPrice <= price || oldPrice <= 0) return null;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}
