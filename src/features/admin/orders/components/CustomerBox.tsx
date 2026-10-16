import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import type { OrderDetail } from "../server/queries";
import { badRate } from "../status";
import { CourierLinks } from "./CourierLinks";

type Props = { order: OrderDetail };

/** Risk at a glance (ADMIN.md 4.3): this phone's history, other orders in 24 h, blocks, bot check. */
export function CustomerBox({ order }: Props) {
  const c = order.customer;
  const rate = c ? badRate(c.orders, c.cancelled, c.returned) : null;
  const others = order.risk.samePhone24h + order.risk.sameIp24h;
  return (
    <section className="flex flex-col gap-2 rounded-sm border border-border p-3 text-sm">
      <h2 className="text-lg font-semibold">Customer</h2>
      {c ? (
        <>
          <p>
            <Link href={`/admin/customers/${c.id}`} className="text-accent-text underline">{c.orders} order(s) from this phone</Link>
            {" · "}{c.delivered} delivered · total spent {formatPrice(c.totalSpent)}
          </p>
          <p className={rate !== null && rate >= 30 ? "font-semibold text-danger" : ""}>
            Cancelled or returned: {c.cancelled + c.returned}{rate !== null ? ` (${rate}%)` : ""}
          </p>
          {c.note ? <p className="rounded-sm bg-bg-subtle p-2">Staff note: {c.note}</p> : null}
        </>
      ) : null}
      {others ? (
        <p className="text-warning">
          {order.risk.samePhone24h} other order(s) from this phone and {order.risk.sameIp24h} from this IP within 24 h
        </p>
      ) : null}
      {order.risk.phoneBlocked ? <p className="font-semibold text-danger">This phone is blocked</p> : null}
      {order.risk.ipBlocked ? <p className="font-semibold text-danger">This IP is blocked</p> : null}
      {order.unverified ? <p className="font-semibold text-warning">Unverified: placed without a bot check</p> : null}
      <CourierLinks phone={order.phone} />
    </section>
  );
}
