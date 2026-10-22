// Order and payment status names and the allowed moves. No imports, so `npm test` runs it.
// The moves mirror set_order_status (docs/layouts/TRACK-ORDER.md section 7); the database is
// the real check, this only decides which buttons to show.

export const ORDER_STATUSES = ["pending_confirmation", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ["unpaid", "awaiting_verification", "paid", "refunded"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_confirmation: "Pending confirmation",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  awaiting_verification: "Awaiting verification",
  paid: "Paid",
  refunded: "Refunded",
};

const MOVES: Record<OrderStatus, OrderStatus[]> = {
  pending_confirmation: ["confirmed", "cancelled"],
  confirmed: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

/** The statuses an order may move to next, in button order. */
export const nextStatuses = (status: string): OrderStatus[] => MOVES[status as OrderStatus] ?? [];

/** Badge colour of an order status (ADMIN-UI.md 3.7): waiting = warning, done = success, stopped = danger. */
export function statusTone(status: string): "neutral" | "success" | "warning" | "danger" {
  if (status === "pending_confirmation") return "warning";
  if (status === "delivered") return "success";
  if (status === "cancelled" || status === "returned") return "danger";
  return "neutral";
}

/** Badge colour of a payment status: a TrxID to check = warning, paid = success. */
export function paymentTone(status: string): "neutral" | "success" | "warning" | "danger" {
  if (status === "awaiting_verification") return "warning";
  if (status === "paid") return "success";
  return "neutral";
}

export const statusLabel = (status: string) => STATUS_LABELS[status as OrderStatus] ?? status;
export const paymentLabel = (status: string) => PAYMENT_LABELS[status as PaymentStatus] ?? status;

/** At or above this cancelled-and-returned share a customer gets a danger badge (owner, Oct 22). */
export const RISK_RATE = 40;

/** Cancelled and returned share of all a customer's orders, as a whole percent (null: no orders). */
export function badRate(orders: number, cancelled: number, returned: number): number | null {
  return orders > 0 ? Math.round(((cancelled + returned) / orders) * 100) : null;
}
