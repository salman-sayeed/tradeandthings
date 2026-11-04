import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import { categoryCrumbs } from "../category-scope";
import type { ProductDetail } from "../types";
import { getCategoryTree } from "./lookups";

/** The one size label of products without sizes (SKU.md 5.4) */
const ONE_SIZE = "OS";

export type ProductResult = { found: false } | { found: true; product: ProductDetail };

/**
 * Product page data by slug, cached under `products` (PRODUCT-PAGE.md section 2). RLS hides
 * removed and inactive products, which then 404. Null when the database could not be read.
 */
export const getProduct = cachedQuery(
  "catalog-product",
  ["products", "categories"],
  async (slug: string): Promise<ProductResult> => {
    const { data: row, error } = await createPublicClient()
      .from("products")
      .select(
        "id, slug, name, product_code, price, old_price, in_stock, upcoming, show_price, description, specs, size_chart_url, seo_title, seo_description, category_id, brands(name), variants(id, size_label, sku, sort_order), product_images(position, url_400, url_800, url_1200, blur_data_url, alt)",
      )
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw error;
    if (!row) return { found: false };

    const tree = await getCategoryTree();
    if (!tree) throw new Error("category tree unavailable");
    const category = tree.find((c) => c.id === row.category_id);
    if (!category) return { found: false }; // its category is hidden
    const parent = category.parentId ? tree.find((c) => c.id === category.parentId) ?? null : null;
    if (category.parentId && !parent) return { found: false };

    const variants = [...row.variants]
      .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
      .map((v) => ({ id: String(v.id), sizeLabel: v.size_label, sku: v.sku }));
    if (!variants.length) return { found: false }; // cannot be bought

    const specs = Array.isArray(row.specs)
      ? row.specs.flatMap((s) =>
          s && typeof s === "object" && !Array.isArray(s) && typeof s.label === "string" && typeof s.value === "string"
            ? [{ label: s.label, value: s.value }]
            : [],
        )
      : [];

    return {
      found: true,
      product: {
        id: String(row.id),
        slug: row.slug,
        name: row.name,
        productCode: row.product_code,
        price: row.price,
        oldPrice: row.old_price,
        inStock: row.in_stock && !row.upcoming,
        upcoming: row.upcoming,
        priceHidden: row.upcoming && !row.show_price,
        brand: row.brands?.name ?? null,
        images: [...row.product_images]
          .sort((a, b) => a.position - b.position)
          .map((i) => ({ src400: i.url_400, src800: i.url_800, src1200: i.url_1200, blurDataUrl: i.blur_data_url ?? undefined, alt: i.alt })),
        variants,
        hasSizes: !(variants.length === 1 && variants[0]!.sizeLabel === ONE_SIZE),
        sizeChartUrl: row.size_chart_url ?? category.sizeChartUrl,
        description: row.description,
        specs,
        seoTitle: row.seo_title,
        seoDescription: row.seo_description,
        breadcrumbs: [
          ...categoryCrumbs({ category, parent }, true),
          { name: row.name, href: null },
        ],
        categoryName: parent ? `${parent.name} ${category.name}` : category.name,
        categoryId: category.id,
        topCategoryId: parent?.id ?? category.id,
      },
    };
  },
  null,
);

/** Slugs built at deploy time: the best sellers. The rest build on first request (SPEC section 4). */
export async function topProductSlugs(limit: number): Promise<string[]> {
  const { data, error } = await createPublicClient()
    .from("products")
    .select("slug")
    .order("units_sold", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("[topProductSlugs]", error);
    return [];
  }
  return data.map((p) => p.slug);
}
