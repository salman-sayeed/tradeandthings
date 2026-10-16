import Link from "next/link";
import { ProductGrid } from "@/features/catalog/components/ProductGrid";
import { CATEGORY_SECTION_MOBILE_COUNT } from "../constants";
import { getCategoryProducts } from "../server/getCategoryProducts";
import { SectionHeader } from "./SectionHeader";

type CategoryProductSectionProps = { slug: string; title: string };

/** Newest products of one category (with subcategories): 12 on desktop, 6 on mobile, See All below. */
export async function CategoryProductSection({ slug, title }: CategoryProductSectionProps) {
  const products = await getCategoryProducts(slug);
  if (products.length === 0) return null;
  const headingId = `home-${slug}`;
  return (
    <section aria-labelledby={headingId} className="container-page mt-[var(--section-gap)]">
      <SectionHeader id={headingId} title={title} />
      <ProductGrid products={products} variant="compact" mobileLimit={CATEGORY_SECTION_MOBILE_COUNT} />
      <div className="mt-6 flex justify-center">
        <Link href={`/${slug}`} className="flex min-h-11 items-center rounded-md border border-text px-6 text-sm font-semibold hover:bg-bg-subtle">
          See All
        </Link>
      </div>
    </section>
  );
}
