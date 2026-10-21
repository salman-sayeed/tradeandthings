import type { OrderStatus, PaymentStatus } from "./types.ts";

// Customer wording for statuses (TRACK-ORDER.md sections 4 and 5). Database codes are never shown.

export const STEPS = [
  { status: "pending_confirmation", label: "Order placed" },
  { status: "confirmed", label: "Confirmed" },
  { status: "packed", label: "Packed" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
] as const;

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_confirmation: "Waiting for confirmation",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  awaiting_verification: "Awaiting verification",
  paid: "Paid",
  refunded: "Refunded",
};

export type TimelineStep = {
  label: string;
  state: "done" | "current" | "upcoming";
  /** when the order reached this step (from the status history) */
  at: string | null;
};

export type Timeline = {
  steps: TimelineStep[];
  /** Cancelled or Returned replace the progress with a status box; reached steps stay, grayed */
  ended: { status: "cancelled" | "returned"; at: string | null } | null;
};

export function buildTimeline(status: OrderStatus, history: { status: string; at: string }[]): Timeline {
  const reachedAt = (s: string) => history.filter((h) => h.status === s).at(-1)?.at ?? null;
  const ended = status === "cancelled" || status === "returned" ? { status, at: reachedAt(status) } : null;
  // The furthest normal step reached: the current status, or (if ended) the last step in the history.
  const current = ended
    ? Math.max(-1, ...history.map((h) => STEPS.findIndex((s) => s.status === h.status)))
    : STEPS.findIndex((s) => s.status === status);
  const steps = STEPS.map((s, i): TimelineStep => ({
    label: s.label,
    state: i < current || (ended && i === current) ? "done" : i === current ? "current" : "upcoming",
    at: i <= current ? reachedAt(s.status) : null,
  }));
  return { steps, ended };
}

/** The bKash/bank panel shows while the order still needs or awaits a payment (section 5). */
export function showPaymentPanel(o: { needsPaymentProof: boolean; paymentStatus: PaymentStatus; status: OrderStatus }): boolean {
  return (
    o.needsPaymentProof &&
    (o.paymentStatus === "unpaid" || o.paymentStatus === "awaiting_verification") &&
    o.status !== "cancelled" &&
    o.status !== "returned"
  );
}
