/** Props contract for every product card (PRODUCT-CARD.md section 2). */
export type ProductCardData = {
  id: string;
  slug: string;
  /** Color is part of the name: "Polo T-Shirt - Green" */
  name: string;
  /** WebP, 4:5 portrait. Empty strings when the product has no image (card shows a gray box). */
  image: {
    src400: string;
    src800: string;
    src1200: string;
    blurDataUrl?: string;
    alt: string;
  };
  /** Gallery image 2, listing variant only */
  hoverImage?: { src800: string; alt: string };
  /** Whole taka */
  price: number;
  oldPrice: number | null;
  /** false when every variant has zero stock */
  inStock: boolean;
  /** more than one variant: both buttons open the size popup */
  hasOptions: boolean;
  /** used when hasOptions is false */
  defaultVariantId: string;
  priority?: boolean;
};

export type ProductCardVariant = "compact" | "listing";

/** One size in the popup, from the live stock call */
export type VariantOption = {
  id: string;
  sizeLabel: string;
  stock: number;
  price: number;
};
