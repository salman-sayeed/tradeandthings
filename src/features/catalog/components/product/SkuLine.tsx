/** Product code until a size is chosen, then the variant SKU (PRODUCT-PAGE.md section 5) */
export function SkuLine({ sku }: { sku: string }) {
  return (
    <p className="text-sm text-text-muted">
      SKU: <span className="tabular-nums">{sku}</span>
    </p>
  );
}
