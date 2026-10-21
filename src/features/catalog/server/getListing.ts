import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import { categoryCrumbs, categoryTitle, childrenOf, topCategories, type CategoryNode } from "../category-scope";
import { DEFAULT_PARAMS } from "../listing-params";
import type { ListingData, OptionGroup, PriceBounds } from "../types";
import { getSizeSets, type FilterGroupDef } from "./lookups";
import { resolveScope } from "./resolveScope";
import { searchProducts, sizeOptions } from "./searchProducts";

/** Slider step (section 4.2): bounds are rounded outwards to it */
const PRICE_STEP = 50;

export type ListingPage =
  | { found: false }
  | {
      found: true;
      /** Tab title without the site name */
      title: string;
      h1: string;
      intro: string | null;
      /** Base path, the canonical URL of every filtered version */
      path: string;
      listing: ListingData;
    };

/**
 * A category, subcategory or the search page as first rendered: header, filter definitions,
 * price bounds and the first 12 products, newest first (CATEGORY-LISTING.md section 9).
 * Cached under `categories` and `products`; null when the database could not be read.
 */
export const getListing = cachedQuery(
  "catalog-listing",
  ["categories", "products"],
  async (path: string | null): Promise<ListingPage> => {
    const rs = await resolveScope(path);
    if (!rs) return { found: false };
    const { scope, resolved, tree, groups } = rs;

    const sizeSets = await getSizeSets();
    if (!sizeSets) throw new Error("size sets unavailable");

    const [initial, priceBounds, categoryGroup, ownGroups, sizeGroup] = await Promise.all([
      searchProducts(scope, DEFAULT_PARAMS, { start: 0, pages: 1 }),
      getPriceBounds(scope.categoryIds),
      resolved
        ? resolved.parent
          ? null
          : categoriesGroup(resolved.children, (c) => [c.id])
        : categoriesGroup(topCategories(tree), (c) => [c.id, ...childrenOf(tree, c.id).map((x) => x.id)]),
      ownFilterGroups(groups),
      sizeOptions(scope, DEFAULT_PARAMS, sizeSets),
    ]);

    const listing: ListingData = {
      scope: path,
      breadcrumbs: resolved ? categoryCrumbs(resolved) : [{ name: "Home", href: "/" }, { name: "Search", href: null }],
      searchIn: resolved ? resolved.category.name : null,
      categoryGroup,
      ownGroups,
      sizeGroup,
      priceBounds,
      initial,
    };
    if (!resolved) return { found: true, title: "Search", h1: "Search", intro: null, path: "/search", listing };
    return {
      found: true,
      title: categoryTitle(resolved),
      h1: resolved.category.name,
      intro: resolved.category.intro,
      path: `/${resolved.path}`,
      listing,
    };
  },
  null,
);

/** Lowest and highest product price in the scope, rounded out to the slider step */
async function getPriceBounds(categoryIds: number[] | null): Promise<PriceBounds | null> {
  const supabase = createPublicClient();
  const query = (ascending: boolean) => {
    let q = supabase.from("products").select("price");
    if (categoryIds) q = q.in("category_id", categoryIds);
    return q.order("price", { ascending }).limit(1).maybeSingle();
  };
  const [low, high] = await Promise.all([query(true), query(false)]);
  if (low.error) throw low.error;
  if (high.error) throw high.error;
  if (!low.data || !high.data) return null;
  const min = Math.floor(low.data.price / PRICE_STEP) * PRICE_STEP;
  const max = Math.ceil(high.data.price / PRICE_STEP) * PRICE_STEP;
  return min < max ? { min, max } : null;
}

/** "Categories": the given categories that have at least one product, sub-headed by group label */
async function categoriesGroup(categories: CategoryNode[], idsOf: (c: CategoryNode) => number[]): Promise<OptionGroup | null> {
  if (!categories.length) return null;
  const supabase = createPublicClient();
  const checks = await Promise.all(
    categories.map((c) => supabase.from("products").select("id").in("category_id", idsOf(c)).limit(1)),
  );
  const withProducts = categories.filter((_, i) => {
    const check = checks[i]!;
    if (check.error) throw check.error;
    return check.data.length > 0;
  });
  if (!withProducts.length) return null;

  // Footwear: "Men" and "Women" sub-headings from group_label, in first-seen order
  const headings = [...new Set(withProducts.map((c) => c.groupLabel))];
  const sections = headings.map((heading) => ({
    heading,
    options: withProducts.filter((c) => c.groupLabel === heading).map((c) => ({ value: c.slug, label: c.name })),
  }));
  return { param: "sub", title: "Categories", sections };
}

/** A subcategory's own groups, showing only options at least one active product is tagged with */
async function ownFilterGroups(groups: FilterGroupDef[]): Promise<OptionGroup[]> {
  const optionIds = groups.flatMap((g) => g.options.map((o) => o.id));
  if (!optionIds.length) return [];
  const { data, error } = await createPublicClient()
    .from("product_filter_options")
    .select("option_id, products!inner(id)")
    .in("option_id", optionIds);
  if (error) throw error;
  const used = new Set(data.map((r) => r.option_id));
  return groups
    .map((g) => ({
      param: `f_${g.slug}`,
      title: g.name,
      sections: [{ heading: null, options: g.options.filter((o) => used.has(o.id)).map((o) => ({ value: o.slug, label: o.label })) }],
    }))
    .filter((g) => g.sections[0]!.options.length > 0);
}
