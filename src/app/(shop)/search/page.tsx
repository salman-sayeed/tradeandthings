import type { Metadata } from "next";
import { CategoryPage } from "@/features/catalog/components/listing/CategoryPage";
import { loadListing } from "@/features/catalog/server/listingRoute";

// Search results (CATEGORY-LISTING.md section 12). The page is cached; the query in ?q= is
// read and searched in the browser through /api/products. Never indexed.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
  alternates: { canonical: "/search" },
};

export default async function SearchPage() {
  const page = await loadListing(null);
  return <CategoryPage header={null} listing={page.listing} />;
}
