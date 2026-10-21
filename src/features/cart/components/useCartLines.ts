"use client";

import { useCallback, useEffect, useState } from "react";
import type { CartItem, CartLineData, CartResponse } from "../schemas";

export type CartLinesState =
  | { status: "loading"; lines: CartLineData[] }
  | { status: "ready"; lines: CartLineData[] }
  | { status: "error"; lines: CartLineData[] };

/**
 * Live data for the stored lines from POST /api/cart (never cached). Fetched while `active`,
 * again whenever a variant is added or removed (not on quantity changes), and on retry().
 */
export function useCartLines(items: CartItem[], active: boolean) {
  const [state, setState] = useState<CartLinesState>({ status: "loading", lines: [] });
  const [attempt, setAttempt] = useState(0);
  const idsKey = items.map((i) => i.variantId).sort().join(",");

  useEffect(() => {
    if (!active || !idsKey) return;
    const controller = new AbortController();
    setState((s) => {
      const known = new Set(s.lines.map((l) => l.variantId));
      const allKnown = idsKey.split(",").every((id) => known.has(id));
      // Removing a line needs no spinner: the data for the rest is already here.
      return { status: allKnown && s.status === "ready" ? "ready" : "loading", lines: s.lines };
    });
    fetch("/api/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: idsKey.split(",").map((variantId) => ({ variantId, qty: 1 })) }),
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => res.json() as Promise<CartResponse>)
      .then((data) => setState(data.ok ? { status: "ready", lines: data.lines } : (s) => ({ status: "error", lines: s.lines })))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setState((s) => ({ status: "error", lines: s.lines }));
        if (!(error instanceof DOMException)) console.error("[cart]", error);
      });
    return () => controller.abort();
  }, [active, idsKey, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
