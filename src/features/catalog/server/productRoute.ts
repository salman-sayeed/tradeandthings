import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageOpenGraph } from "@/lib/seo";
import { plainSummary } from "../lib/parseDescription";
import { getProduct, topProductSlugs } from "./getProduct";
import { getRelatedProducts } from "./getRelatedProducts";

/** Best sellers built at deploy time; others on first request (SPEC section 4) */
const PREBUILT_PRODUCTS = 50;
const META_DESCRIPTION_MAX = 155;

export async function productStaticParams() {
  return (await topProductSlugs(PREBUILT_PRODUCTS)).map((slug) => ({ slug }));
}

/** Product and related products, or the route's not-found page (removed products). */
export async function loadProduct(slug: string) {
  const result = await getProduct(slug);
  if (!result) throw new Error(`product ${slug} unavailable`);
  if (!result.found) notFound();
  const { product } = result;
  const related = await getRelatedProducts(Number(product.id), product.categoryId, product.topCategoryId);
  return { product, related };
}

/** Title, description, canonical and Open Graph image 1 (PRODUCT-PAGE.md section 11) */
export async function productMetadata(slug: string): Promise<Metadata> {
  const result = await getProduct(slug);
  if (!result?.found) return {};
  const p = result.product;
  const description =
    p.seoDescription ||
    plainSummary(p.description, META_DESCRIPTION_MAX) ||
    `${p.name} in ${p.categoryName}${p.brand ? ` by ${p.brand}` : ""}. Order online with delivery across Bangladesh.`;
  const image = p.images[0];
  return {
    title: p.seoTitle || p.name,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: pageOpenGraph({
      title: p.name,
      description,
      url: `/product/${p.slug}`,
      ...(image ? { images: [{ url: image.src1200, width: 1200, height: 1500, alt: image.alt }] } : {}),
    }),
  };
}
