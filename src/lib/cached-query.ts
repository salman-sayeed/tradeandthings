import { unstable_cache } from "next/cache";

/** Cache tags for shop data. Admin edits expire them with expireShopTags (lib/shop-cache.ts). */
export const SHOP_CACHE_TAGS = ["hero", "categories", "products", "brands", "content"] as const;
export type ShopCacheTag = (typeof SHOP_CACHE_TAGS)[number];

/** Safety-net revalidation for cached shop reads (SPEC section 4: 120 to 300 seconds). */
const REVALIDATE_SECONDS = 300;

/**
 * Cached read for ISR pages (no cookies, so pages stay static). If the query throws,
 * Next keeps serving the last cached value; with no cached value the caller gets
 * `fallback`, so a section renders nothing instead of breaking the page.
 */
export function cachedQuery<A extends unknown[], T>(
  key: string,
  tags: ShopCacheTag[],
  query: (...args: A) => Promise<T>,
  fallback: T,
): (...args: A) => Promise<T> {
  // Arguments become part of the cache key (unstable_cache), so each slug is cached apart.
  const cached = unstable_cache(query, [key], { tags, revalidate: REVALIDATE_SECONDS });
  return async (...args: A) => {
    try {
      return await cached(...args);
    } catch (error) {
      console.error(`[${key}] query failed`, error);
      return fallback;
    }
  };
}
