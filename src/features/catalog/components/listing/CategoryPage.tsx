import { Suspense } from "react";
import type { ListingData } from "../../types";
import { CategoryHeader } from "./CategoryHeader";
import { ListingFromUrl } from "./ListingFromUrl";
import { ListingLayout } from "./ListingLayout";

type CategoryPageProps = {
  /** null on the search page (its header follows the query, in the browser) */
  header: { title: string; intro: string | null } | null;
  listing: ListingData;
};

/**
 * One template for every category, subcategory and the search page. The cached HTML holds
 * the header and the first 12 products; the URL's filters are applied after load.
 */
export function CategoryPage({ header, listing }: CategoryPageProps) {
  return (
    <div className="container-page pb-[var(--section-gap)]">
      {header ? <CategoryHeader breadcrumbs={listing.breadcrumbs} title={header.title} intro={header.intro} /> : null}
      <Suspense fallback={<ListingLayout data={listing} />}>
        <ListingFromUrl data={listing} />
      </Suspense>
    </div>
  );
}
