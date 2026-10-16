import Link from "next/link";
import { formatDateTime } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import type { OrderRow } from "../server/queries";
import { paymentLabel, statusLabel } from "../status";

type Props = { rows: OrderRow[]; methods: Record<string, string>; channels: Record<string, string> };

/** Order rows: columns on wide screens, stacked below 768 px (ADMIN.md section 1). */
export function OrderList({ rows, methods, channels }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">No orders found.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {rows.map((o) => (
        <li key={o.orderNumber}>
          <Link
            href={`/admin/orders/${o.orderNumber}`}
            className="flex flex-wrap gap-x-3 gap-y-1 py-2 text-sm md:grid md:grid-cols-[10rem_8rem_1fr_7rem_5rem_7rem_9rem_9rem_5rem] md:items-center"
          >
            <span className="w-full font-mono font-semibold md:w-auto">{o.orderNumber}</span>
            <span className="text-text-muted">{formatDateTime(o.placedAt)}</span>
            <span className="min-w-0">{o.customerName}</span>
            <span className="font-mono">{o.phone}</span>
            <span className="font-semibold">{formatPrice(o.total)}</span>
            <span>{methods[o.paymentMethod] ?? o.paymentMethod}</span>
            <span>{statusLabel(o.status)}</span>
            <span className={o.paymentStatus === "awaiting_verification" ? "text-warning" : "text-text-muted"}>{paymentLabel(o.paymentStatus)}</span>
            <span className="text-text-muted">{channels[o.channel] ?? o.channel}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
