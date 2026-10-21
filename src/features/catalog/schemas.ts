import { z } from "zod";

/** Product id sent by the size popup to the live stock action */
export const productIdSchema = z.string().regex(/^\d{1,18}$/);

// ---------------------------------------------------------------------------
// Listing URL parameters (CATEGORY-LISTING.md section 9). One schema for client and server.
// Every field falls back to its default on an invalid value; unknown parameters are ignored.
// ---------------------------------------------------------------------------

export const SORT_KEYS = ["newest", "price_asc", "price_desc", "name_asc", "name_desc", "popular"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const PAGE_SIZE = 12;
/** Pages one API request may return (section 6) */
export const MAX_PAGES_PER_REQUEST = 10;
/** Highest `page` kept in the URL */
export const MAX_PAGE = 100;
export const MAX_PRICE = 10_000_000;
export const SEARCH_MIN = 2;
export const SEARCH_MAX = 60;
const MAX_VALUES = 30;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SIZE_CODE = /^[a-z0-9]{1,4}$/;

/** "a,b,a" -> ["a", "b"] keeping only values that match; sorted so equal filters give equal URLs */
const listOf = (pattern: RegExp) =>
  z
    .string()
    .transform((value) =>
      [...new Set(value.toLowerCase().split(",").map((v) => v.trim()).filter((v) => pattern.test(v)))]
        .sort()
        .slice(0, MAX_VALUES),
    )
    .catch([]);

const price = z.coerce.number().int().min(0).max(MAX_PRICE).nullable().catch(null);

export const listingParamsSchema = z.object({
  stock: z
    .string()
    .transform((v) => [...new Set(v.split(","))].filter((s): s is "in" | "out" => s === "in" || s === "out").sort())
    .catch([]),
  min: price,
  max: price,
  sub: listOf(SLUG),
  size: listOf(SIZE_CODE),
  sort: z.enum(SORT_KEYS).catch("newest"),
  q: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(SEARCH_MIN).max(SEARCH_MAX))
    .catch(""),
  page: z.coerce.number().int().min(1).max(MAX_PAGE).catch(1),
});

export const groupOptionsSchema = listOf(SLUG);
export const groupSlugSchema = z.string().regex(SLUG).max(60);

/** Which products the API searches: one category path ("men", "men/polo-tshirt") or all */
export const scopeSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)?$/)
  .nullable()
  .catch(null);

export const apiWindowSchema = z.object({
  start: z.coerce.number().int().min(0).max(MAX_PAGE).catch(0),
  pages: z.coerce.number().int().min(1).max(MAX_PAGES_PER_REQUEST).catch(1),
});
