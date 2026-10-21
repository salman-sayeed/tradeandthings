/** Small text pill with the brand name; no link, no logo (PRODUCT-PAGE.md section 5) */
export function BrandBadge({ brand }: { brand: string }) {
  return <span className="inline-flex self-start rounded-full border border-border px-3 py-0.5 text-xs font-semibold">{brand}</span>;
}
