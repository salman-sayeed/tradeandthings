import type { ProductCardData } from "../types.ts";

/** Columns for a product card. RLS returns only active variants of active products. */
export const PRODUCT_CARD_SELECT =
  "id, slug, name, price, old_price, in_stock, upcoming, show_price, variants(id, sku, sort_order), product_images(position, url_400, url_800, url_1200, blur_data_url, alt)";

export type ProductCardRow = {
  id: number;
  slug: string;
  name: string;
  price: number;
  old_price: number | null;
  in_stock: boolean;
  upcoming: boolean;
  show_price: boolean;
  variants: { id: number; sku: string; sort_order: number }[];
  product_images: {
    position: number;
    url_400: string;
    url_800: string;
    url_1200: string;
    blur_data_url: string | null;
    alt: string;
  }[];
};

/** Database row -> the card's props contract. A product with no variant cannot be bought: dropped. */
export function toProductCardData(row: ProductCardRow): ProductCardData | null {
  const variants = [...row.variants].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  const first = variants[0];
  if (!first) return null;
  const main = row.product_images.find((i) => i.position === 1);
  const second = row.product_images.find((i) => i.position === 2);
  return {
    id: String(row.id),
    slug: row.slug,
    name: row.name,
    image: {
      src400: main?.url_400 ?? "",
      src800: main?.url_800 ?? "",
      src1200: main?.url_1200 ?? "",
      blurDataUrl: main?.blur_data_url ?? undefined,
      alt: row.name,
    },
    hoverImage: second ? { src800: second.url_800, alt: second.alt } : undefined,
    price: row.price,
    oldPrice: row.old_price,
    inStock: row.in_stock && !row.upcoming,
    upcoming: row.upcoming,
    priceHidden: row.upcoming && !row.show_price,
    hasOptions: variants.length > 1,
    defaultVariantId: String(first.id),
    defaultSku: first.sku,
  };
}

export function toProductCards(rows: ProductCardRow[]): ProductCardData[] {
  return rows.map(toProductCardData).filter((p): p is ProductCardData => p !== null);
}
