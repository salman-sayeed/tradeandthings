import { formatPrice } from "@/lib/format-price";

export type OrderSummaryProps = {
  subtotal: number | null;
  /** null until district and area are chosen */
  deliveryCharge: number | null;
  discount: number;
  total: number | null;
  /** bKash or bank: "Pay now"; cash on delivery: "Due on delivery" */
  paysNow: boolean;
  loading: boolean;
};

/** One summary for every payment method (CHECKOUT.md section 8). All amounts come from the server. */
export function OrderSummary({ subtotal, deliveryCharge, discount, total, paysNow, loading }: OrderSummaryProps) {
  const amount = (v: number | null) => (v === null ? "—" : formatPrice(v));
  return (
    <section aria-labelledby="summary-title" aria-busy={loading} className="flex flex-col gap-2">
      <h2 id="summary-title" className="text-xl font-semibold">Summary</h2>
      <dl className={`flex flex-col gap-2 text-sm tabular-nums ${loading ? "opacity-60" : ""}`}>
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{amount(subtotal)}</dd></div>
        <div className="flex justify-between gap-4">
          <dt>Delivery charge</dt>
          <dd className="text-right">
            {deliveryCharge === null ? (
              <span className="text-text-muted">Calculated after you choose your area</span>
            ) : deliveryCharge === 0 ? "Free" : formatPrice(deliveryCharge)}
          </dd>
        </div>
        {discount > 0 ? (
          <div className="flex justify-between"><dt>Coupon discount</dt><dd>−{formatPrice(discount)}</dd></div>
        ) : null}
        <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
          <dt>Total</dt><dd>{deliveryCharge === null ? "—" : amount(total)}</dd>
        </div>
        {deliveryCharge !== null && total !== null ? (
          <div className="flex justify-between text-text-muted">
            <dt>{paysNow ? "Pay now" : "Due on delivery"}</dt><dd>{formatPrice(total)}</dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}
