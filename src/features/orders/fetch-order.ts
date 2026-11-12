import { lookupSchema } from "./schemas";
import type { LookupResult } from "./types";

const NOT_FOUND = "We could not find an order with this number and phone";

/** Browser helper: POST /api/orders/lookup. The same message for every failure. */
export async function fetchOrder(number: string, phone: string): Promise<LookupResult & { phone?: string }> {
  const parsed = lookupSchema.safeParse({ number, phone });
  if (!parsed.success) return { ok: false, message: NOT_FOUND };
  try {
    const res = await fetch("/api/orders/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });
    const result = (await res.json()) as LookupResult;
    return result.ok ? { ...result, phone: parsed.data.phone } : result;
  } catch {
    return { ok: false, message: "Could not reach the shop. Check your connection and try again." };
  }
}

/** Browser helper: GET /api/account/order. The order only when it belongs to the signed-in account. */
export async function fetchAccountOrder(number: string): Promise<LookupResult> {
  try {
    const res = await fetch(`/api/account/order?number=${encodeURIComponent(number)}`, { cache: "no-store" });
    return (await res.json()) as LookupResult;
  } catch {
    return { ok: false, message: "Could not reach the shop. Check your connection and try again." };
  }
}
