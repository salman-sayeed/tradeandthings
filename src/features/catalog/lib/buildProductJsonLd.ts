import { plainSummary } from "./parseDescription.ts";

export type ProductJsonLdInput = {
  name: string;
  /** 1200 px image URLs in order */
  images: string[];
  description: string | null;
  productCode: string;
  brand: string | null;
  price: number;
  inStock: boolean;
  /** Upcoming with the price hidden: no Offer at all (an upcoming product is never in stock) */
  priceHidden?: boolean;
  url: string;
};

/** Product structured data with one Offer (PRODUCT-PAGE.md section 11) */
export function buildProductJsonLd(p: ProductJsonLdInput) {
  const description = plainSummary(p.description, 500);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    ...(p.images.length ? { image: p.images.slice(0, 5) } : {}),
    ...(description ? { description } : {}),
    sku: p.productCode,
    ...(p.brand ? { brand: { "@type": "Brand", name: p.brand } } : {}),
    ...(p.priceHidden
      ? {}
      : {
          offers: {
            "@type": "Offer",
            price: p.price,
            priceCurrency: "BDT",
            availability: p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            itemCondition: "https://schema.org/NewCondition",
            url: p.url,
          },
        }),
  };
}
