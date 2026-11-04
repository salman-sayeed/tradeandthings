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
  /** false when every variant has zero stock, and always false for an upcoming product */
  inStock: boolean;
  /** Not orderable yet: "Upcoming" badge instead of the stock or discount label, photo not faded */
  upcoming: boolean;
  /** Upcoming only: "Price coming soon" instead of the price */
  priceHidden: boolean;
  /** more than one variant: both buttons open the size popup */
  hasOptions: boolean;
  /** used when hasOptions is false */
  defaultVariantId: string;
  /** SKU of defaultVariantId, for analytics events */
  defaultSku: string;
  priority?: boolean;
};

export type ProductCardVariant = "compact" | "listing";

/** One size in the popup, from the live stock call */
export type VariantOption = {
  id: string;
  /** Variant SKU (docs/SKU.md), for analytics events */
  sku: string;
  sizeLabel: string;
  stock: number;
  price: number;
};

// ---------------------------------------------------------------------------
// Listing pages (CATEGORY-LISTING.md). Props contract for the listing components.
// ---------------------------------------------------------------------------

/** One breadcrumb item; `href` null on the current page */
export type Crumb = { name: string; href: string | null };

export type FilterOption = { value: string; label: string };

/** A checkbox group. `param` is its URL key: "sub", "size" or "f_<group slug>" */
export type OptionGroup = {
  param: string;
  title: string;
  /** Sub-headings ("Men" / "Women" in Footwear, size types); heading null when there is one section */
  sections: { heading: string | null; options: FilterOption[] }[];
};

export type PriceBounds = { min: number; max: number };

export type ResultPage = {
  products: ProductCardData[];
  total: number;
};

/** Everything a listing renders before any filter is applied (cached with the page) */
export type ListingData = {
  /** API scope: "men", "men/polo-tshirt", or null for the whole shop (search) */
  scope: string | null;
  breadcrumbs: Crumb[];
  /** Name for "Search in Men..."; null hides the in-section search (search page) */
  searchIn: string | null;
  /** Stock and price always exist; these groups are shown when they have options */
  categoryGroup: OptionGroup | null;
  ownGroups: OptionGroup[];
  sizeGroup: OptionGroup | null;
  priceBounds: PriceBounds | null;
  /** First 12 products, newest first */
  initial: ResultPage;
};

/** One response of GET /api/products */
export type ProductsResponse = ResultPage & {
  /** Sizes in stock for the other active filters; absent when the cached list is still right */
  sizeGroup?: OptionGroup | null;
};

// ---------------------------------------------------------------------------
// Product page (PRODUCT-PAGE.md section 2). Cached data: stock and price are re-read live.
// ---------------------------------------------------------------------------

export type GalleryImage = { src400: string; src800: string; src1200: string; blurDataUrl?: string; alt: string };

/** One size as cached with the page; live stock comes from getVariantStock */
export type ProductVariant = { id: string; sizeLabel: string; sku: string };

export type ProductDetail = {
  id: string;
  slug: string;
  name: string;
  productCode: string;
  price: number;
  oldPrice: number | null;
  /** Always false for an upcoming product */
  inStock: boolean;
  upcoming: boolean;
  /** Upcoming only: "Price coming soon" instead of the price */
  priceHidden: boolean;
  brand: string | null;
  images: GalleryImage[];
  variants: ProductVariant[];
  /** false for one `OS` variant: no size boxes, no size chart */
  hasSizes: boolean;
  /** The product's own chart, else its subcategory's */
  sizeChartUrl: string | null;
  description: string | null;
  specs: { label: string; value: string }[];
  seoTitle: string | null;
  seoDescription: string | null;
  breadcrumbs: Crumb[];
  /** Category and subcategory names for the generated meta description */
  categoryName: string;
  categoryId: number;
  /** Top-level category id, for related products */
  topCategoryId: number;
};
