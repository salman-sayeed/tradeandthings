import {
  groupOptionsSchema,
  groupSlugSchema,
  listingParamsSchema,
  type SortKey,
} from "./schemas.ts";

/** The listing state held in the URL (CATEGORY-LISTING.md section 9). */
export type ListingParams = {
  /** [] or ["in", "out"] mean all products */
  stock: ("in" | "out")[];
  min: number | null;
  max: number | null;
  /** Subcategory slugs (main category pages), top-level slugs (search page) */
  sub: string[];
  /** f_<group slug> -> option slugs */
  filters: Record<string, string[]>;
  /** Size codes, lowercase as in the URL ("m", "xl", "32") */
  size: string[];
  sort: SortKey;
  q: string;
  /** Pages loaded: the first page x 12 products */
  page: number;
};

export const DEFAULT_PARAMS: ListingParams = {
  stock: [],
  min: null,
  max: null,
  sub: [],
  filters: {},
  size: [],
  sort: "newest",
  q: "",
  page: 1,
};

type ParamSource = { get(name: string): string | null; keys(): IterableIterator<string> | string[] };

const FILTER_PREFIX = "f_";

/** URL -> params. Invalid values fall back to defaults; min above max drops both. */
export function parseListingParams(source: ParamSource): ListingParams {
  const raw = (name: string) => source.get(name) ?? undefined;
  const base = listingParamsSchema.parse({
    stock: raw("stock"),
    min: raw("min") || null,
    max: raw("max") || null,
    sub: raw("sub"),
    size: raw("size"),
    sort: raw("sort"),
    q: raw("q"),
    page: raw("page"),
  });

  const filters: Record<string, string[]> = {};
  for (const key of [...source.keys()].sort()) {
    if (!key.startsWith(FILTER_PREFIX)) continue;
    const group = groupSlugSchema.safeParse(key.slice(FILTER_PREFIX.length));
    if (!group.success) continue;
    const options = groupOptionsSchema.parse(source.get(key) ?? "");
    if (options.length) filters[group.data] = options;
  }

  const priceValid = base.min === null || base.max === null || base.min <= base.max;
  return {
    ...base,
    min: priceValid ? base.min : null,
    max: priceValid ? base.max : null,
    filters,
  };
}

/** Params -> query string, defaults left out, keys in a fixed order (same filters, same URL). */
export function serializeListingParams(params: ListingParams): string {
  const out = new URLSearchParams();
  const stock = effectiveStock(params.stock);
  if (stock) out.set("stock", stock);
  if (params.min !== null) out.set("min", String(params.min));
  if (params.max !== null) out.set("max", String(params.max));
  if (params.sub.length) out.set("sub", [...params.sub].sort().join(","));
  for (const group of Object.keys(params.filters).sort()) {
    const options = params.filters[group] ?? [];
    if (options.length) out.set(`${FILTER_PREFIX}${group}`, [...options].sort().join(","));
  }
  if (params.size.length) out.set("size", [...params.size].sort().join(","));
  if (params.sort !== "newest") out.set("sort", params.sort);
  if (params.q) out.set("q", params.q);
  if (params.page > 1) out.set("page", String(params.page));
  // Commas stay readable in the address bar
  return out.toString().replace(/%2C/g, ",");
}

/** One ticked stock box filters; none or both mean all products */
export function effectiveStock(stock: ListingParams["stock"]): "in" | "out" | null {
  return stock.length === 1 ? stock[0]! : null;
}

/** True when the cached first page (newest, no filters) is already the right list */
export function isDefaultListing(params: ListingParams): boolean {
  return serializeListingParams({ ...params, page: 1 }) === "";
}

/** Number shown on the mobile Filters button: one per ticked value, price counts once */
export function countActiveFilters(params: ListingParams): number {
  return (
    (effectiveStock(params.stock) ? 1 : 0) +
    (params.min !== null || params.max !== null ? 1 : 0) +
    params.sub.length +
    Object.values(params.filters).reduce((n, options) => n + options.length, 0) +
    params.size.length
  );
}

/** "Clear all": every filter and the in-section search go; the sort order stays */
export function clearFilters(params: ListingParams): ListingParams {
  return { ...DEFAULT_PARAMS, sort: params.sort };
}

/** Price inputs from the shopper: whole taka, inside the bounds, min never above max */
export function correctPriceRange(
  min: number | null,
  max: number | null,
  bounds: { min: number; max: number },
): { min: number | null; max: number | null } {
  const clamp = (v: number | null) =>
    v === null || !Number.isFinite(v) ? null : Math.min(Math.max(Math.round(v), bounds.min), bounds.max);
  let lo = clamp(min);
  let hi = clamp(max);
  if (lo !== null && hi !== null && lo > hi) [lo, hi] = [hi, lo];
  // A value at the bound is the same as no limit
  if (lo === bounds.min) lo = null;
  if (hi === bounds.max) hi = null;
  return { min: lo, max: hi };
}

/** Ticked values of a checkbox group by its URL key ("sub", "size", "f_<group>") */
export function groupValues(params: ListingParams, param: string): string[] {
  if (param === "sub") return params.sub;
  if (param === "size") return params.size;
  if (param.startsWith(FILTER_PREFIX)) return params.filters[param.slice(FILTER_PREFIX.length)] ?? [];
  return [];
}

export function withGroupValues(params: ListingParams, param: string, values: string[]): ListingParams {
  const sorted = [...new Set(values)].sort();
  if (param === "sub") return { ...params, sub: sorted };
  if (param === "size") return { ...params, size: sorted };
  if (!param.startsWith(FILTER_PREFIX)) return params;
  const filters = { ...params.filters };
  const group = param.slice(FILTER_PREFIX.length);
  if (sorted.length) filters[group] = sorted;
  else delete filters[group];
  return { ...params, filters };
}
