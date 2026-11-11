import { formatDateTime } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import { cardClass } from "../../components/classes";
import type { OrderDetail } from "../server/queries";
import { NoAddressBadge } from "./NoAddressBadge";

type Props = { order: OrderDetail };

/** "sent · 11 Nov 2026, 14:05", "no email" when the customer gave none (SPEC section 16). */
function emailLabel({ email, confirmationEmail: c }: OrderDetail): string {
  if (!email) return "no email";
  if (!c.status) return "not sent yet";
  return c.at ? `${c.status} · ${formatDateTime(c.at)}` : c.status;
}

/** Items (as saved with the order), totals, shipping details, the customer's note and the IP. */
export function OrderSummary({ order }: Props) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className={`${cardClass} flex flex-col gap-2 p-4`}>
        <h2 className="text-base font-semibold">Items</h2>
        <ul className="flex flex-col divide-y divide-border text-sm">
          {order.items.map((i) => (
            <li key={i.id} className="flex flex-wrap justify-between gap-x-3 py-2">
              <span className="flex flex-col">
                <span className="font-semibold">{i.name}</span>
                <span className="font-mono text-xs text-text-muted">{i.sku} · Size {i.sizeLabel}</span>
                {i.returnOutcome ? <span className="text-xs text-warning">Returned: {i.returnOutcome === "restock" ? "restocked" : "damaged"}</span> : null}
              </span>
              <span>{i.qty} × {formatPrice(i.unitPrice)} = <strong>{formatPrice(i.lineTotal)}</strong></span>
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
          <dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd>
          <dt>Delivery</dt><dd>{formatPrice(order.deliveryCharge)}</dd>
          {order.discount ? (<><dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt><dd>−{formatPrice(order.discount)}</dd></>) : null}
          <dt className="font-semibold">Total</dt><dd className="font-semibold">{formatPrice(order.total)}</dd>
          <dt>Paid</dt><dd>{formatPrice(order.paidAmount)}</dd>
          <dt>Due</dt><dd>{formatPrice(order.dueAmount)}</dd>
        </dl>
      </section>
      <section className={`${cardClass} flex flex-col gap-2 p-4 text-sm`}>
        <h2 className="text-base font-semibold">Shipping</h2>
        <p className="font-semibold">{order.customerName}</p>
        <p className="font-mono">{order.phone}</p>
        {order.email ? <p>{order.email}</p> : null}
        {order.address ? <p className="break-words">{order.address}</p> : <p><NoAddressBadge /></p>}
        <p>{order.areaName}, {order.districtName}</p>
        {order.note ? <p className="rounded-sm bg-bg-subtle p-2">Customer note: {order.note}</p> : null}
        {order.courierName ? (
          <p>
            Courier: {order.courierName}{order.trackingNumber ? ` · ${order.trackingNumber}` : ""}
            {order.trackingUrl ? <> · <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="text-accent-text underline">Track</a></> : null}
          </p>
        ) : null}
        {order.cancelReason ? <p className="text-warning">Cancel reason: {order.cancelReason}</p> : null}
        <p className="text-text-muted">Placed {formatDateTime(order.placedAt)} · IP {order.ip ?? "unknown"}</p>
        <p className="text-text-muted">Confirmation email: {emailLabel(order)}</p>
      </section>
    </div>
  );
}
