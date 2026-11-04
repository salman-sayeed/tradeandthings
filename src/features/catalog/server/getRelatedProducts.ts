import "server-only";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import { childrenOf } from "../category-scope";
import type { ProductCardData } from "../types";
import { getCategoryTree } from "./lookups";
import { PRODUCT_CARD_SELECT, toProductCards } from "./productCards";

const WANTED = 4;
/** Fewer than this and the section is hidden (PRODUCT-PAGE.md section 10) */
const MINIMUM = 3;

/**
 * "You may also like": in-stock products of the same subcategory by units sold then newest,
 * filled from the same top-level category. Empty when fewer than 3 are found.
 */
export const getRelatedProducts = cachedQuery(
  "catalog-related",
  ["products", "categories"],
  async (productId: number, categoryId: number, topCategoryId: number): Promise<ProductCardData[]> => {
    const supabase = createPublicClient();
    const query = (categoryIds: number[], exclude: number[]) =>
      supabase
        .from("products")
        .select(PRODUCT_CARD_SELECT)
        .in("category_id", categoryIds)
        .eq("in_stock", true)
        .eq("upcoming", false)
        .not("id", "in", `(${exclude.join(",")})`)
        .order("units_sold", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(WANTED);

    const same = await query([categoryId], [productId]);
    if (same.error) throw same.error;
    let rows = same.data;

    if (rows.length < WANTED) {
      const tree = (await getCategoryTree()) ?? [];
      const family = [topCategoryId, ...childrenOf(tree, topCategoryId).map((c) => c.id)].filter((id) => id !== categoryId);
      if (family.length) {
        const more = await query(family, [productId, ...rows.map((r) => r.id)]);
        if (more.error) throw more.error;
        rows = [...rows, ...more.data].slice(0, WANTED);
      }
    }
    const cards = toProductCards(rows);
    return cards.length >= MINIMUM ? cards : [];
  },
  [],
);
