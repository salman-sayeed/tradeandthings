import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import { effectiveStock, type ListingParams } from "../listing-params";
import { PAGE_SIZE, type SortKey } from "../schemas";
import type { OptionGroup, ResultPage } from "../types";
import type { SizeSet } from "./lookups";
import { PRODUCT_CARD_SELECT, toProductCards, type ProductCardRow } from "./productCards";

/** What a listing may search, resolved from the category tree (never from the browser) */
export type SearchScope = {
  /** Category ids searched; null = the whole shop (search page) */
  categoryIds: number[] | null;
  /** `sub` slug -> the category ids it selects */
  subIds: Map<string, number[]>;
  /** f_<group slug> -> option slug -> option id (subcategory pages only) */
  groups: Map<string, Map<string, number>>;
};

/** Sizes of products without sizes; never a size filter option */
const NO_SIZE_SET = "FREE";
/** PostgREST returns at most this many rows; enough for one category's size options */
const FACET_ROW_LIMIT = 1000;

const SORT_COLUMNS: Record<SortKey, { column: string; ascending: boolean }[]> = {
  newest: [{ column: "created_at", ascending: false }],
  price_asc: [{ column: "price", ascending: true }],
  price_desc: [{ column: "price", ascending: false }],
  name_asc: [{ column: "name", ascending: true }],
  name_desc: [{ column: "name", ascending: false }],
  popular: [{ column: "units_sold", ascending: false }, { column: "created_at", ascending: false }],
};

/**
 * Search text -> safe ilike pattern. Only letters, digits, spaces and - & ' . survive, so the
 * value cannot break out of the PostgREST filter. A full variant SKU searches its product code.
 */
export function searchPattern(q: string): string | null {
  const clean = q.normalize("NFC").replace(/[^\p{L}\p{N}\s\-&'.]/gu, " ").replace(/\s+/g, " ").trim();
  if (clean.length < 2) return null;
  const sku = clean.toUpperCase().match(/^([A-Z]{2}-[A-Z]{3}-\d{3,}-[A-Z]{3})-[A-Z0-9]{1,4}$/);
  return `"*${sku ? sku[1] : clean}*"`;
}

type Narrowed = { categoryIds: number[] | null; productIds: number[] | null; empty: boolean };

/** Applies the `sub` and filter-group parameters, which need lookups before the main query */
async function narrow(scope: SearchScope, params: ListingParams): Promise<Narrowed> {
  let categoryIds = scope.categoryIds;
  const subs = params.sub.flatMap((slug) => scope.subIds.get(slug) ?? []);
  if (subs.length) categoryIds = categoryIds ? subs.filter((id) => categoryIds!.includes(id)) : subs;

  // Within a group: OR (any ticked option). Between groups: AND (intersection).
  const optionSets = Object.entries(params.filters)
    .map(([group, slugs]) => slugs.map((s) => scope.groups.get(group)?.get(s)).filter((id): id is number => id !== undefined))
    .filter((ids) => ids.length > 0);

  let productIds: number[] | null = null;
  if (optionSets.length) {
    const supabase = createPublicClient();
    const results = await Promise.all(
      optionSets.map((ids) => supabase.from("product_filter_options").select("product_id").in("option_id", ids)),
    );
    for (const result of results) {
      if (result.error) throw result.error;
      const ids = new Set(result.data.map((r) => r.product_id));
      productIds = productIds === null ? [...ids] : productIds.filter((id) => ids.has(id));
    }
  }
  const empty = (categoryIds !== null && categoryIds.length === 0) || (productIds !== null && productIds.length === 0);
  return { categoryIds, productIds, empty };
}

/** The select string is built at run time, so rows are typed by the mappers, not here */
function productsQuery(select: string, count?: "exact") {
  return createPublicClient().from("products").select(select, count ? { count } : undefined);
}
type ProductsQuery = ReturnType<typeof productsQuery>;

/** Filters shared by the result query and the size options query (everything except size) */
function applyFilters(query: ProductsQuery, params: ListingParams, narrowed: Narrowed): ProductsQuery {
  let q = query;
  if (narrowed.categoryIds) q = q.in("category_id", narrowed.categoryIds);
  if (narrowed.productIds) q = q.in("id", narrowed.productIds);
  const stock = effectiveStock(params.stock);
  if (stock) q = q.eq("in_stock", stock === "in");
  if (stock === "in") q = q.eq("upcoming", false); // upcoming cannot be bought
  if (params.min !== null) q = q.gte("price", params.min);
  if (params.max !== null) q = q.lte("price", params.max);
  const pattern = params.q ? searchPattern(params.q) : null;
  if (pattern) q = q.or(`name.ilike.${pattern},product_code.ilike.${pattern}`);
  return q;
}

/**
 * One page window of products for a listing: `start` and `pages` count pages of 12.
 * Out-of-stock products always come last, then the chosen sort, then newest id.
 * Sizes: a product matches when any ticked size has stock above zero (section 4.5).
 */
export async function searchProducts(
  scope: SearchScope,
  params: ListingParams,
  window: { start: number; pages: number },
): Promise<ResultPage> {
  const narrowed = await narrow(scope, params);
  if (narrowed.empty) return { products: [], total: 0 };

  const sizes = params.size.map((s) => s.toUpperCase());
  const select = sizes.length ? `${PRODUCT_CARD_SELECT}, sz:variants!inner(size_label)` : PRODUCT_CARD_SELECT;
  let query = applyFilters(productsQuery(select, "exact"), params, narrowed);
  if (sizes.length) query = query.in("sz.size_label", sizes).gt("sz.stock_qty", 0);

  query = query.order("in_stock", { ascending: false });
  for (const { column, ascending } of SORT_COLUMNS[params.sort]) query = query.order(column, { ascending });
  query = query.order("id", { ascending: false });

  const from = window.start * PAGE_SIZE;
  const { data, error, count } = await query.range(from, from + window.pages * PAGE_SIZE - 1);
  if (error) throw error;
  const products = toProductCards(data as unknown as ProductCardRow[]);
  if (window.start === 0) products.slice(0, 3).forEach((p) => (p.priority = true));
  return { products, total: count ?? products.length };
}

/**
 * Size options: sizes in stock among the products matching the other filters, grouped by
 * size type with sub-headings only when more than one type is present. Null: no sizes.
 */
export async function sizeOptions(scope: SearchScope, params: ListingParams, sizeSets: SizeSet[]): Promise<OptionGroup | null> {
  const narrowed = await narrow(scope, params);
  if (narrowed.empty) return null;
  const query = applyFilters(productsQuery("size_set, iv:variants(size_label)").neq("size_set", NO_SIZE_SET), params, narrowed);
  const { data, error } = await query.gt("iv.stock_qty", 0).limit(FACET_ROW_LIMIT);
  if (error) throw error;
  const rows = data as unknown as { size_set: string; iv: { size_label: string }[] }[];

  const present = new Map<string, Set<string>>();
  for (const row of rows) {
    for (const v of row.iv) {
      if (!present.has(row.size_set)) present.set(row.size_set, new Set());
      present.get(row.size_set)!.add(v.size_label);
    }
  }
  // Ticked sizes stay visible even when the other filters leave them without stock
  const selected = new Set(params.size.map((s) => s.toUpperCase()));
  return buildSizeGroup(sizeSets, present, selected);
}

export function buildSizeGroup(sizeSets: SizeSet[], present: Map<string, Set<string>>, selected: Set<string>): OptionGroup | null {
  const seen = new Set<string>();
  const sections: OptionGroup["sections"] = sizeSets
    .filter((set) => set.code !== NO_SIZE_SET)
    .map((set) => {
      const labels = set.labels.filter((label) => {
        const show = present.get(set.code)?.has(label) || (selected.has(label) && !seen.has(label));
        if (show) seen.add(label);
        return show;
      });
      return { heading: set.name, options: labels.map((label) => ({ value: label.toLowerCase(), label })) };
    })
    .filter((section) => section.options.length > 0);
  if (!sections.length) return null;
  if (sections.length === 1) sections[0]!.heading = null;
  return { param: "size", title: "Size", sections };
}
