import "server-only";
import { PRODUCT_CARD_SELECT, toProductCards } from "@/features/catalog/server/productCards";
import type { ProductCardData } from "@/features/catalog/types";
import { cachedQuery } from "@/lib/cached-query";
import { createPublicClient } from "@/lib/supabase/public";
import { NEW_ARRIVAL_COUNT } from "../constants";

/** Latest active products by creation date. Out-of-stock products may appear. */
export const getNewArrivals = cachedQuery(
  "home-new-arrivals",
  ["products"],
  async (): Promise<ProductCardData[]> => {
    const { data, error } = await createPublicClient()
      .from("products")
      .select(PRODUCT_CARD_SELECT)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(NEW_ARRIVAL_COUNT);
    if (error) throw error;
    return toProductCards(data);
  },
  [],
);
