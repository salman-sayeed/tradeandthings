// SKU preview for the product form (docs/SKU.md sections 2 and 8). The database builds the real
// codes in its triggers; this mirrors them so staff see the SKUs before saving.

export type SkuParts = {
  topCode: string; // 2 letters (SKU.md 5.1)
  subCode: string | null; // 3 letters, or null when the category has no subcategories (-> GEN)
  styleNumber: number;
  colourCode: string;
  sizes: string[];
};

export function styleCode({ topCode, subCode, styleNumber }: Omit<SkuParts, "colourCode" | "sizes">): string {
  return `${topCode}-${subCode ?? "GEN"}-${styleNumber}`;
}

export function productCode(parts: Omit<SkuParts, "sizes">): string {
  return `${styleCode(parts)}-${parts.colourCode}`;
}

export function variantSkus(parts: SkuParts): string[] {
  const code = productCode(parts);
  return parts.sizes.map((size) => `${code}-${size}`);
}

/** The style number next_style_number will hand out: 101 for a new counter (SKU.md section 2). */
export function nextStyleNumber(lastNumber: number | null | undefined): number {
  return lastNumber == null ? 101 : lastNumber + 1;
}

export const SKU_FORMAT = /^[A-Z]{2}-[A-Z]{3}-[1-9][0-9]{2,}-[A-Z]{3}-[A-Z0-9]{1,4}$/;
