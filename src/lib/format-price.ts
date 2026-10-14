const formatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** The one price formatter for the whole site: 1250 -> "৳1,250" (PRODUCT-CARD.md section 7). */
export function formatPrice(amount: number): string {
  return `৳${formatter.format(Math.round(amount))}`;
}
