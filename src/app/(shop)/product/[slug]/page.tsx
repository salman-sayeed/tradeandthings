import { ProductPage } from "@/features/catalog/components/product/ProductPage";
import { loadProduct, productMetadata, productStaticParams } from "@/features/catalog/server/productRoute";

// Product page (docs/layouts/PRODUCT-PAGE.md). ISR: best sellers are built at deploy, the rest
// on first request; revalidated by tag on edit. Live stock and price load in the browser.
export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = productStaticParams;

export async function generateMetadata({ params }: Props) {
  return productMetadata((await params).slug);
}

export default async function ProductRoute({ params }: Props) {
  const { product, related } = await loadProduct((await params).slug);
  return <ProductPage product={product} related={related} />;
}
