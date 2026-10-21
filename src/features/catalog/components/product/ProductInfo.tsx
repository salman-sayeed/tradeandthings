import { BrandBadge } from "./BrandBadge";

/** Name (the page's one H1) and the brand pill. Price and everything live is in PurchasePanel. */
export function ProductInfo({ name, brand }: { name: string; brand: string | null }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-semibold md:text-3xl">{name}</h1>
      {brand ? <BrandBadge brand={brand} /> : null}
    </div>
  );
}
