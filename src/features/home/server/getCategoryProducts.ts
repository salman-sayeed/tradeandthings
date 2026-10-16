import "server-only";
import { PRODUCT_CARD_SELECT, toProductCards } from "@/features/catalog/server/productCards";
import type { ProductCardData } from "@/features/catalog/types";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import { CATEGORY_SECTION_COUNT } from "../constants";

/** Latest active products in a top-level category and its subcategories. */
export const getCategoryProducts = cachedQuery(
  "home-category-products",
  ["products", "categories"],
  async (slug: string): Promise<ProductCardData[]> => {
    const supabase = createPublicClient();
    const top = await supabase.from("categories").select("id").eq("slug", slug).is("parent_id", null).maybeSingle();
    if (top.error) throw top.error;
    if (!top.data) return [];

    const subs = await supabase.from("categories").select("id").eq("parent_id", top.data.id);
    if (subs.error) throw subs.error;
    const ids = [top.data.id, ...subs.data.map((c) => c.id)];

    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_CARD_SELECT)
      .in("category_id", ids)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(CATEGORY_SECTION_COUNT);
    if (error) throw error;
    return toProductCards(data);
  },
  [],
);
