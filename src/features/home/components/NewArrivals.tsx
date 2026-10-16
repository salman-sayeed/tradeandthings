import { ProductGrid } from "@/features/catalog/components/ProductGrid";
import { getNewArrivals } from "../server/getNewArrivals";
import { SectionHeader } from "./SectionHeader";

/** Latest products: 4 per row on desktop, 2 on mobile; count from NEW_ARRIVAL_COUNT. */
export async function NewArrivals() {
  const products = await getNewArrivals();
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="home-new-arrivals" className="container-page mt-[var(--section-gap)]">
      <SectionHeader id="home-new-arrivals" title="New Arrival" />
      <ProductGrid products={products} variant="compact" />
    </section>
  );
}
