import { formatPrice } from "@/lib/format-price";
import { PAYMENT_STATUS_LABEL } from "../timeline";
import type { OrderView } from "../types";

export type OrderSummaryProps = Pick<
  OrderView,
  "subtotal" | "deliveryCharge" | "discount" | "total" | "paidAmount" | "dueAmount" | "paymentStatus"
>;

/** Money rows from the saved order, never recalculated (TRACK-ORDER.md section 6). */
export function OrderSummary(o: OrderSummaryProps) {
  const row = "flex justify-between gap-4";
  return (
    <section aria-labelledby="order-summary-title" className="flex flex-col gap-2">
      <h2 id="order-summary-title" className="text-xl font-semibold">Order summary</h2>
      <dl className="flex flex-col gap-2 text-sm tabular-nums">
        <div className={row}><dt>Subtotal</dt><dd>{formatPrice(o.subtotal)}</dd></div>
        <div className={row}><dt>Delivery fee</dt><dd>{o.deliveryCharge === 0 ? "Free" : `+${formatPrice(o.deliveryCharge)}`}</dd></div>
        {o.discount > 0 ? <div className={row}><dt>Coupon discount</dt><dd>−{formatPrice(o.discount)}</dd></div> : null}
        <div className={`${row} border-t border-border pt-2 text-base font-semibold`}><dt>Grand total</dt><dd>{formatPrice(o.total)}</dd></div>
        <div className={row}><dt>Total paid</dt><dd>{formatPrice(o.paidAmount)}</dd></div>
        <div className={`${row} font-semibold`}><dt>Amount due</dt><dd>{formatPrice(o.dueAmount)}</dd></div>
        <div className={row}><dt>Payment status</dt><dd>{PAYMENT_STATUS_LABEL[o.paymentStatus]}</dd></div>
      </dl>
    </section>
  );
}
