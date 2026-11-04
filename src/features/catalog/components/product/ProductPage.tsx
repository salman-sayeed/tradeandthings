import { publicEnv } from "@/lib/env";
import type { ProductCardData, ProductDetail } from "../../types";
import { Breadcrumbs } from "../listing/Breadcrumbs";
import { ProductDetails } from "./ProductDetails";
import { ProductGallery } from "./ProductGallery";
import { ProductInfo } from "./ProductInfo";
import { ProductJsonLd } from "./ProductJsonLd";
import { PurchasePanel } from "./PurchasePanel";
import { RelatedProducts } from "./RelatedProducts";

type ProductPageProps = { product: ProductDetail; related: ProductCardData[] };

/**
 * Product page (PRODUCT-PAGE.md): breadcrumb, gallery (about 55%) and information (45%) from
 * 1024 px, then details and related products. Only PurchasePanel needs live data.
 */
export function ProductPage({ product, related }: ProductPageProps) {
  const url = new URL(`/product/${product.slug}`, publicEnv.NEXT_PUBLIC_SITE_URL).toString();
  return (
    <div className="container-page flex flex-col gap-[var(--section-gap)] pb-[var(--section-gap)]">
      <div>
        <Breadcrumbs items={product.breadcrumbs} />
        <div className="grid gap-6 lg:grid-cols-[55fr_45fr] lg:gap-10">
          <ProductGallery images={product.images} name={product.name} />
          <div className="flex flex-col gap-4">
            <ProductInfo name={product.name} brand={product.brand} />
            <PurchasePanel
              productId={product.id}
              name={product.name}
              productCode={product.productCode}
              price={product.price}
              oldPrice={product.oldPrice}
              inStock={product.inStock}
              upcoming={product.upcoming}
              priceHidden={product.priceHidden}
              variants={product.variants}
              hasSizes={product.hasSizes}
              sizeChartUrl={product.hasSizes ? product.sizeChartUrl : null}
              url={url}
              imageSrc={product.images[0]?.src400 ?? ""}
            />
          </div>
        </div>
      </div>
      <ProductDetails description={product.description} specs={product.specs} />
      <RelatedProducts products={related} />
      <ProductJsonLd
        name={product.name}
        images={product.images.map((i) => i.src1200)}
        description={product.description}
        productCode={product.productCode}
        brand={product.brand}
        price={product.price}
        inStock={product.inStock}
        priceHidden={product.priceHidden}
        url={url}
      />
    </div>
  );
}
