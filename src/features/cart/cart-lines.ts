import { CART_LINE_MAX_AGE_MS, LOW_STOCK_THRESHOLD, MAX_QTY_PER_LINE } from "./constants.ts";
import { cartItemsSchema, type CartItem, type CartLineData } from "./schemas.ts";

/** Add units of a variant (1 by default): same variant raises its quantity, up to the per-line cap. */
export function addLine(items: CartItem[], variantId: string, now: number, qty = 1): CartItem[] {
  const units = Math.max(1, Math.floor(qty));
  const existing = items.find((item) => item.variantId === variantId);
  if (!existing) return [...items, { variantId, qty: Math.min(units, MAX_QTY_PER_LINE), addedAt: now }];
  return items.map((item) =>
    item.variantId === variantId ? { ...item, qty: Math.min(item.qty + units, MAX_QTY_PER_LINE) } : item,
  );
}

/** Set a line's quantity, kept between 1 and the per-line cap. */
export function setLineQty(items: CartItem[], variantId: string, qty: number): CartItem[] {
  const clamped = Math.max(1, Math.min(Math.floor(qty), MAX_QTY_PER_LINE));
  return items.map((item) => (item.variantId === variantId ? { ...item, qty: clamped } : item));
}

/** Put a removed line back at its old position (Undo, CART.md section 6). */
export function restoreLine(items: CartItem[], item: CartItem, index: number): CartItem[] {
  if (items.some((i) => i.variantId === item.variantId)) return items;
  const next = [...items];
  next.splice(Math.min(Math.max(index, 0), next.length), 0, item);
  return next;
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

export type LineProblem = "unavailable" | "out_of_stock" | "not_enough_stock";

/** What the cart and checkout show for one line (CART.md sections 3 and 5). */
export type LineStatus = {
  problem: LineProblem | null;
  /** highest quantity `+` may reach: min(stock, 10) */
  maxQty: number;
  /** "Only N left" (5 or fewer in stock, or the quantity is above stock) */
  onlyLeft: number | null;
  /** "Maximum 10 per order": `+` stopped by the cap while more are in stock */
  atCap: boolean;
};

export function lineStatus(qty: number, line: Pick<CartLineData, "available" | "stock"> | undefined): LineStatus {
  if (!line || !line.available) return { problem: "unavailable", maxQty: 0, onlyLeft: null, atCap: false };
  const maxQty = Math.min(line.stock, MAX_QTY_PER_LINE);
  if (line.stock <= 0) return { problem: "out_of_stock", maxQty: 0, onlyLeft: null, atCap: false };
  const tooMany = qty > line.stock;
  return {
    problem: tooMany ? "not_enough_stock" : null,
    maxQty,
    onlyLeft: tooMany || line.stock <= LOW_STOCK_THRESHOLD ? line.stock : null,
    atCap: qty >= MAX_QTY_PER_LINE && line.stock > MAX_QTY_PER_LINE,
  };
}

/** Subtotal of the lines without problems (CART.md section 5). Display only: checkout recalculates. */
export function validSubtotal(items: CartItem[], lines: CartLineData[]): number {
  const byId = new Map(lines.map((l) => [l.variantId, l]));
  return items.reduce((sum, item) => {
    const line = byId.get(item.variantId);
    return line && lineStatus(item.qty, line).problem === null ? sum + line.unitPrice * item.qty : sum;
  }, 0);
}
