import type { OrderStatus } from "@/features/orders/types";

const LABEL: Record<OrderStatus, string> = {
  pending_confirmation: "Order placed",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

const TONE: Record<OrderStatus, string> = {
  pending_confirmation: "bg-neutral-subtle",
  confirmed: "bg-neutral-subtle",
  packed: "bg-neutral-subtle",
  shipped: "bg-success-subtle",
  delivered: "bg-success-subtle",
  cancelled: "bg-danger-subtle",
  returned: "bg-warning-subtle",
};

/** Order status in the customer's words (ACCOUNT.md section 4). The word is always shown. */
export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold text-text ${TONE[status]}`}>{LABEL[status]}</span>;
}
