import { CART_LINE_MAX_AGE_MS, MAX_QTY_PER_LINE } from "./constants.ts";
import { cartItemsSchema, type CartItem } from "./schemas.ts";

/** Add units of a variant (1 by default): same variant raises its quantity, up to the per-line cap. */
export function addLine(items: CartItem[], variantId: string, now: number, qty = 1): CartItem[] {
  const units = Math.max(1, Math.floor(qty));
  const existing = items.find((item) => item.variantId === variantId);
  if (!existing) return [...items, { variantId, qty: Math.min(units, MAX_QTY_PER_LINE), addedAt: now }];
  return items.map((item) =>
    item.variantId === variantId ? { ...item, qty: Math.min(item.qty + units, MAX_QTY_PER_LINE) } : item,
  );
}

/** Stored data is untrusted: keep valid lines younger than 30 days, quantities capped. */
export function cleanLines(stored: unknown, now: number): CartItem[] {
  const parsed = cartItemsSchema.safeParse(stored);
  if (!parsed.success) return [];
  return parsed.data
    .filter((item) => now - item.addedAt <= CART_LINE_MAX_AGE_MS)
    .map((item) => ({ ...item, qty: Math.min(item.qty, MAX_QTY_PER_LINE) }));
}

/** Number shown on the badge: total units in the cart. */
export function countItems(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.qty, 0);
}
