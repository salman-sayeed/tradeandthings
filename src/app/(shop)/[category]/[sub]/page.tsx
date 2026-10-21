import { CategoryPage } from "@/features/catalog/components/listing/CategoryPage";
import { categoryStaticParams, listingMetadata, loadListing } from "@/features/catalog/server/listingRoute";

// Subcategory listing (docs/layouts/CATEGORY-LISTING.md). ISR, same template as the main page.
export const revalidate = 300;

type Props = { params: Promise<{ category: string; sub: string }> };

export async function generateStaticParams() {
  return (await categoryStaticParams()).flatMap((p) => (p.sub ? [{ category: p.category, sub: p.sub }] : []));
}

export async function generateMetadata({ params }: Props) {
  const { category, sub } = await params;
  return listingMetadata(`${category}/${sub}`);
}

export default async function SubcategoryPage({ params }: Props) {
  const { category, sub } = await params;
  const page = await loadListing(`${category}/${sub}`);
  return <CategoryPage header={{ title: page.h1, intro: page.intro }} listing={page.listing} />;
}
