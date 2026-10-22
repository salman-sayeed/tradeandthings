import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import { categoryHref } from "../category-scope";
import { getCategoryTree } from "./lookups";

export type SitemapEntry = { path: string; lastModified?: string };

/**
 * Category and product URLs for app/sitemap.ts (SPEC section 15). Only what shoppers can open:
 * RLS hides inactive categories and inactive or removed products; products in a hidden category
 * 404, so they are left out. A failed read throws, so the last good sitemap stays cached.
 */
export async function catalogSitemapEntries(): Promise<SitemapEntry[]> {
  const tree = await getCategoryTree();
  if (!tree) throw new Error("category tree unavailable");
  const { data, error } = await createPublicClient().from("products").select("slug, category_id, updated_at");
  if (error) throw error;

  const ids = new Set(tree.map((c) => c.id));
  const categories = tree.flatMap((c) => {
    const parent = c.parentId ? tree.find((p) => p.id === c.parentId) : null;
    return parent === undefined ? [] : [{ path: categoryHref(c, parent) }]; // parent hidden: 404
  });
  const products = data
    .filter((p) => ids.has(p.category_id))
    .map((p) => ({ path: `/product/${p.slug}`, lastModified: p.updated_at }));
  return [...categories, ...products];
}
