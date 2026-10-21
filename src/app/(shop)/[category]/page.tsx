import { CategoryPage } from "@/features/catalog/components/listing/CategoryPage";
import { categoryStaticParams, listingMetadata, loadListing } from "@/features/catalog/server/listingRoute";

// Main category listing (docs/layouts/CATEGORY-LISTING.md). ISR: never reads searchParams,
// cookies or headers; filters in the URL are applied in the browser.
export const revalidate = 300;

type Props = { params: Promise<{ category: string }> };

export async function generateStaticParams() {
  return (await categoryStaticParams()).filter((p) => !p.sub);
}

export async function generateMetadata({ params }: Props) {
  return listingMetadata((await params).category);
}

export default async function MainCategoryPage({ params }: Props) {
  const page = await loadListing((await params).category);
  return <CategoryPage header={{ title: page.h1, intro: page.intro }} listing={page.listing} />;
}
