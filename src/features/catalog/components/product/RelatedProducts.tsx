import type { ProductCardData } from "../../types";
import { ProductCard } from "../ProductCard";

/**
 * "You may also like": one row of compact cards. 4 from 1024 px, 3 from 768 px, a swipe row
 * on phones with about 2.3 cards visible (PRODUCT-PAGE.md section 10). Hidden under 3.
 */
export function RelatedProducts({ products }: { products: ProductCardData[] }) {
  if (products.length < 3) return null;
  return (
    <section aria-labelledby="related-products">
      <h2 id="related-products" className="mb-4 text-xl font-semibold md:text-2xl">You may also like</h2>
      <ul className="-mx-[var(--gutter)] flex snap-x gap-[var(--grid-gap)] overflow-x-auto px-[var(--gutter)] pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-4">
        {products.map((product, i) => (
          <li key={product.id} className={`w-[40%] shrink-0 snap-start md:w-auto ${i === 3 ? "md:max-lg:hidden" : ""}`}>
            <ProductCard product={product} variant="compact" />
          </li>
        ))}
      </ul>
    </section>
  );
}
