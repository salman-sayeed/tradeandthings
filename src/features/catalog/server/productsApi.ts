import "server-only";
import { isDefaultListing, parseListingParams } from "../listing-params";
import { apiWindowSchema, scopeSchema } from "../schemas";
import type { ProductsResponse } from "../types";
import { getSizeSets } from "./lookups";
import { resolveScope } from "./resolveScope";
import { searchProducts, sizeOptions } from "./searchProducts";

export type ProductsApiResult = { status: 200; body: ProductsResponse } | { status: 404 | 503; body: { error: string } };

/**
 * GET /api/products: a window of products for a listing's URL parameters plus `scope`,
 * `start` and `pages` (CATEGORY-LISTING.md section 9). Public data only; no cookies.
 * Size options are recomputed only when other filters narrow the list.
 */
export async function getProductsForQuery(query: URLSearchParams): Promise<ProductsApiResult> {
  const params = parseListingParams(query);
  const scopePath = scopeSchema.parse(query.get("scope"));
  const window = apiWindowSchema.parse({ start: query.get("start") ?? undefined, pages: query.get("pages") ?? undefined });
  try {
    const rs = await resolveScope(scopePath);
    if (!rs) return { status: 404, body: { error: "not_found" } };
    const narrowsSizes = !isDefaultListing({ ...params, size: [], sort: "newest" });
    const sizeSets = narrowsSizes ? await getSizeSets() : null;
    const [page, sizeGroup] = await Promise.all([
      searchProducts(rs.scope, params, window),
      sizeSets ? sizeOptions(rs.scope, params, sizeSets) : Promise.resolve(undefined),
    ]);
    return { status: 200, body: sizeGroup === undefined ? page : { ...page, sizeGroup } };
  } catch (error) {
    console.error("[api/products]", error);
    return { status: 503, body: { error: "unavailable" } };
  }
}
