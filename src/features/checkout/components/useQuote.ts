"use client";

import { useCallback, useEffect, useState } from "react";
import type { QuoteRequest } from "../schemas";
import type { CheckoutQuote, QuoteResponse } from "../types";

const DEBOUNCE_MS = 300;

export type QuoteState = {
  status: "idle" | "loading" | "ready" | "error";
  quote: CheckoutQuote | null;
};

/**
 * The server's quote for what is on screen (POST /api/checkout/quote, never cached). Re-asked
 * shortly after lines, area or coupon change. The browser shows these amounts and never
 * computes its own.
 */
export function useQuote(request: QuoteRequest | null) {
  const [state, setState] = useState<QuoteState>({ status: "idle", quote: null });
  const [attempt, setAttempt] = useState(0);
  const body = request ? JSON.stringify(request) : null;

  useEffect(() => {
    if (!body) {
      setState({ status: "idle", quote: null });
      return;
    }
    const controller = new AbortController();
    setState((s) => ({ ...s, status: "loading" }));
    const timer = setTimeout(() => {
      fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        cache: "no-store",
        signal: controller.signal,
      })
        .then((res) => res.json() as Promise<QuoteResponse>)
        .then((data) => setState(data.ok ? { status: "ready", quote: data.quote } : (s) => ({ ...s, status: "error" })))
        .catch(() => {
          if (!controller.signal.aborted) setState((s) => ({ ...s, status: "error" }));
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [body, attempt]);

  const refresh = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, refresh };
}
