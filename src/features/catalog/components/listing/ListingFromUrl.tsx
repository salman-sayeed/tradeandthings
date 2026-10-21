"use client";

import { useSearchParams } from "next/navigation";
import { parseListingParams } from "../../listing-params";
import type { ListingData } from "../../types";
import { ListingLayout } from "./ListingLayout";

/**
 * Reads the filters from the URL in the browser. It sits in a Suspense boundary whose
 * fallback is the cached first page, so the page itself never reads searchParams (ISR).
 */
export function ListingFromUrl({ data }: { data: ListingData }) {
  const searchParams = useSearchParams();
  return <ListingLayout data={data} urlParams={parseListingParams(searchParams)} />;
}
