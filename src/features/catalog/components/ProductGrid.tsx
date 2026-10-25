import type { ProductCardData, ProductCardVariant } from "../types";
import { ProductCard } from "./ProductCard";

type ProductGridProps = {
  products: ProductCardData[];
  variant: ProductCardVariant;
  /** Below 768 px show only this many (the rest are hidden by CSS, so their lazy images never load) */
  mobileLimit?: number;
};

/** 2 columns below 768 px; from 768 px 4 (compact, home) or 3 (listing). */
export function ProductGrid({ products, variant, mobileLimit }: ProductGridProps) {
  return (
    <ul className={`grid grid-cols-2 gap-[var(--grid-gap)] ${variant === "compact" ? "gap-y-8 md:grid-cols-4 md:gap-y-12" : "md:grid-cols-3"}`}>
      {products.map((product, index) => (
        <li key={product.id} className={mobileLimit !== undefined && index >= mobileLimit ? "max-md:hidden" : undefined}>
          <ProductCard product={product} variant={variant} />
        </li>
      ))}
    </ul>
  );
}
