"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PAGE_SIZE } from "../../schemas";
import { ProductCardSkeleton } from "../ProductCardSkeleton";
import { ProductGrid } from "../ProductGrid";
import type { ListingResults } from "./useListing";

type ProductResultsProps = {
  results: ListingResults;
  /** Filters or search are active (changes the empty message) */
  filtered: boolean;
  /** Text and link when the scope itself has no products */
  emptyText: string;
  emptyLink: { href: string; label: string };
  onLoadMore: () => void;
  onRetry: () => void;
  onClearAll: () => void;
};

/** Grid, skeletons, "Showing X of Y", Load more, empty and error states (section 6). */
export function ProductResults({ results, filtered, emptyText, emptyLink, onLoadMore, onRetry, onClearAll }: ProductResultsProps) {
  const { products, total, status } = results;
  const listRef = useRef<HTMLDivElement>(null);
  const shownBefore = useRef(products.length);
  const [announce, setAnnounce] = useState("");

  // After Load more: focus the first new product and tell screen readers how many arrived
  useEffect(() => {
    const before = shownBefore.current;
    shownBefore.current = products.length;
    if (status !== "ready" || products.length <= before || before === 0) {
      if (status === "ready" && before === 0) setAnnounce(`${total} ${total === 1 ? "product" : "products"}`);
      return;
    }
    setAnnounce(`${products.length - before} more products loaded`);
    listRef.current?.querySelectorAll<HTMLAnchorElement>("li h3 a")[before]?.focus({ preventScroll: false });
  }, [products.length, status, total]);

  const button = "min-h-11 rounded-md border border-text px-5 text-sm font-semibold hover:bg-bg-subtle";

  let body: React.ReactNode;
  if (status === "loading") {
    body = (
      <ul aria-busy="true" aria-label="Loading products" className="grid grid-cols-2 gap-[var(--grid-gap)] md:grid-cols-3">
        {Array.from({ length: PAGE_SIZE }, (_, i) => (
          <li key={i}><ProductCardSkeleton /></li>
        ))}
      </ul>
    );
  } else if (status === "error" && products.length === 0) {
    body = (
      <div className="flex flex-col items-start gap-3 py-10">
        <p>Could not load products.</p>
        <button type="button" onClick={onRetry} className={button}>Try again</button>
      </div>
    );
  } else if (products.length === 0) {
    body = filtered ? (
      <div className="flex flex-col items-start gap-3 py-10">
        <p>No products match your filters.</p>
        <button type="button" onClick={onClearAll} className={button}>Clear all filters</button>
      </div>
    ) : (
      <div className="flex flex-col items-start gap-3 py-10">
        <p>{emptyText}</p>
        <Link href={emptyLink.href} className="text-accent-text underline hover:text-primary">{emptyLink.label}</Link>
      </div>
    );
  } else {
    body = (
      <>
        <div ref={listRef}>
          <ProductGrid products={products} variant="listing" />
        </div>
        <div className="mt-8 flex flex-col items-center gap-3">
          <p className="text-sm text-text-muted">Showing {products.length} of {total} products</p>
          {status === "error-more" ? (
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm">Could not load products.</p>
              <button type="button" onClick={onRetry} className={button}>Try again</button>
            </div>
          ) : products.length < total ? (
            <button
              type="button"
              onClick={onLoadMore}
              aria-busy={status === "loading-more"}
              className={`${button} relative min-w-36`}
            >
              <span className={status === "loading-more" ? "invisible" : undefined}>Load more</span>
              {status === "loading-more" ? (
                <Loader2 aria-label="Loading" size={18} className="absolute inset-0 m-auto motion-safe:animate-spin" />
              ) : null}
            </button>
          ) : null}
        </div>
      </>
    );
  }

  return (
    <div>
      <p aria-live="polite" className="sr-only">{announce}</p>
      {body}
    </div>
  );
}
