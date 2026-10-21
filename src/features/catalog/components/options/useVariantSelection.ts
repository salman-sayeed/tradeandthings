"use client";

import { useCallback, useEffect, useState } from "react";
import { getVariantStock } from "../../server/getVariantStock";
import type { VariantOption } from "../../types";

type Status = "loading" | "ready" | "error";

/**
 * Size selection with live stock: fetched when `active` turns on (popup opens). Nothing is
 * pre-selected; sold-out sizes cannot be chosen. Reused by the product page (PRODUCT-CARD.md 6),
 * which passes its cached sizes as `fallback` so a failed call still lets checkout decide.
 */
export function useVariantSelection(productId: string, active: boolean, fallback?: VariantOption[]) {
  const [status, setStatus] = useState<Status>("loading");
  const [variants, setVariants] = useState<VariantOption[]>([]);
  const [sizeChartUrl, setSizeChartUrl] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [needsSize, setNeedsSize] = useState(false);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const result = await getVariantStock(productId);
      if (!result.ok) throw new Error("stock_unavailable");
      setVariants(result.variants);
      setSizeChartUrl(result.sizeChartUrl);
      setSelectedId((current) => {
        const still = result.variants.find((v) => v.id === current);
        return still && still.stock > 0 ? current : null;
      });
      setStatus("ready");
    } catch {
      if (fallback) setVariants(fallback);
      setStatus("error");
    }
    // fallback is the page's cached data: it does not change while the page is open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  useEffect(() => {
    if (!active) return;
    setNeedsSize(false);
    void load();
  }, [active, load]);

  const selected = variants.find((v) => v.id === selectedId) ?? null;
  const soldOut = status === "ready" && variants.every((v) => v.stock <= 0);

  return {
    status,
    variants,
    sizeChartUrl,
    selected,
    soldOut,
    /** true after Buy now / Add to cart was pressed with no size: show "Please select a size" */
    needsSize,
    select: (id: string) => {
      const variant = variants.find((v) => v.id === id);
      if (!variant || variant.stock <= 0) return;
      setSelectedId(id);
      setNeedsSize(false);
    },
    /** Returns the chosen variant, or flags the missing size and returns null */
    requireSelection: (): VariantOption | null => {
      if (selected) return selected;
      setNeedsSize(true);
      return null;
    },
    retry: load,
  };
}
