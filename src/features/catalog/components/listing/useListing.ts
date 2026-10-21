"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_PARAMS, isDefaultListing, serializeListingParams, type ListingParams } from "../../listing-params";
import { MAX_PAGES_PER_REQUEST, PAGE_SIZE } from "../../schemas";
import type { ListingData, OptionGroup, ProductCardData, ProductsResponse } from "../../types";

export type ResultStatus = "ready" | "loading" | "loading-more" | "error" | "error-more";

export type ListingResults = {
  products: ProductCardData[];
  total: number;
  sizeGroup: OptionGroup | null;
  status: ResultStatus;
};

// Results seen in this tab, by scope and URL: pressing Back from a product shows the same
// list at once (so the scroll position can be restored) instead of skeletons and a refetch.
const seen = new Map<string, ListingResults>();
const MAX_SEEN = 30;

const keyOf = (scope: string | null, params: ListingParams) => `${scope ?? ""}?${serializeListingParams(params)}`;

function remember(key: string, results: ListingResults) {
  seen.delete(key);
  seen.set(key, results);
  if (seen.size > MAX_SEEN) seen.delete(seen.keys().next().value!);
}

function startState(data: ListingData, params: ListingParams): ListingResults {
  if (isDefaultListing(params) && params.page === 1) {
    return { ...data.initial, sizeGroup: data.sizeGroup, status: "ready" };
  }
  const known = seen.get(keyOf(data.scope, params));
  if (known) return known;
  return { products: [], total: 0, sizeGroup: data.sizeGroup, status: "loading" };
}

/** Pages [start, start + pages) from GET /api/products, in requests of up to 10 pages */
async function fetchPages(scope: string | null, params: ListingParams, start: number, pages: number, signal: AbortSignal) {
  const filters = serializeListingParams({ ...params, page: 1 });
  const merged: ProductsResponse = { products: [], total: 0 };
  for (let at = start; at < start + pages; at += MAX_PAGES_PER_REQUEST) {
    const query = new URLSearchParams(filters);
    if (scope) query.set("scope", scope);
    query.set("start", String(at));
    const count = Math.min(MAX_PAGES_PER_REQUEST, start + pages - at);
    query.set("pages", String(count));
    const response = await fetch(`/api/products?${query.toString().replace(/%2C/g, ",").replace(/%2F/g, "/")}`, { signal });
    if (!response.ok) throw new Error(`products ${response.status}`);
    const body = (await response.json()) as ProductsResponse;
    merged.products.push(...body.products);
    merged.total = body.total;
    if (body.sizeGroup !== undefined) merged.sizeGroup = body.sizeGroup;
    if (body.products.length < count * PAGE_SIZE) break; // reached the end of the list
  }
  return merged;
}

function writeUrl(params: ListingParams) {
  const qs = serializeListingParams(params);
  // Next.js syncs useSearchParams with the native history API: no server round trip
  window.history.replaceState(window.history.state, "", qs ? `?${qs}` : window.location.pathname);
}

/**
 * Listing state: the URL parameters and the products for them. The base list comes cached
 * with the page; any other URL is fetched after load (CATEGORY-LISTING.md section 9).
 */
export function useListing(data: ListingData, urlParams: ListingParams = DEFAULT_PARAMS) {
  const [params, setParams] = useState(urlParams);
  const [results, setResults] = useState(() => startState(data, urlParams));
  const request = useRef<AbortController | null>(null);

  const load = useCallback(
    async (next: ListingParams, mode: "replace" | "append", current: ListingResults) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const start = mode === "append" ? next.page - 1 : 0;
      const pages = mode === "append" ? 1 : next.page;
      try {
        const body = await fetchPages(data.scope, next, start, pages, controller.signal);
        const done: ListingResults = {
          products: mode === "append" ? [...current.products, ...body.products] : body.products,
          total: body.total,
          sizeGroup: body.sizeGroup !== undefined ? body.sizeGroup : data.sizeGroup,
          status: "ready",
        };
        remember(keyOf(data.scope, next), done);
        setResults(done);
        if (mode === "append") {
          setParams(next);
          writeUrl(next);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("[listing]", error);
        setResults((r) => ({ ...r, status: mode === "append" ? "error-more" : "error" }));
      }
    },
    [data.scope, data.sizeGroup],
  );

  /** Filters, sort or search changed: back to page 1 */
  const apply = useCallback(
    (changed: ListingParams) => {
      const next = { ...changed, page: 1 };
      setParams(next);
      writeUrl(next);
      const start = startState(data, next);
      setResults(start);
      if (start.status === "loading") void load(next, "replace", start);
      else request.current?.abort();
    },
    [data, load],
  );

  const loadMore = useCallback(() => {
    if (results.status === "loading-more") return;
    const loading = { ...results, status: "loading-more" as const };
    setResults(loading);
    void load({ ...params, page: params.page + 1 }, "append", loading);
  }, [load, params, results]);

  const retry = useCallback(() => {
    if (results.status === "error-more") loadMore();
    else {
      const loading = { ...results, status: "loading" as const };
      setResults(loading);
      void load(params, "replace", loading);
    }
  }, [load, loadMore, params, results]);

  // First render from a filtered URL, and later URL changes this hook did not make
  // (a navbar link to the same category, the navbar search on /search).
  const urlKey = serializeListingParams(urlParams);
  const stateKey = serializeListingParams(params);
  const urlParamsRef = useRef(urlParams);
  urlParamsRef.current = urlParams;
  useEffect(() => {
    if (urlKey !== stateKey) {
      const next = urlParamsRef.current;
      setParams(next);
      const start = startState(data, next);
      setResults(start);
      if (start.status === "loading") void load(next, "replace", start);
    }
    // stateKey is left out on purpose: only a change of the URL itself is handled here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey]);

  useEffect(() => {
    if (results.status === "loading" && results.products.length === 0) void load(params, "replace", results);
    return () => request.current?.abort();
    // Mount only: a filtered link opened directly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { params, results, apply, loadMore, retry };
}
