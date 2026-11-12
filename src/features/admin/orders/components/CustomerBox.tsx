import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import type { OrderDetail } from "../server/queries";
import { cardClass } from "../../components/classes";
import { StatusBadge } from "../../components/StatusBadge";
import { badRate, RISK_RATE } from "../status";
import { CourierLinks } from "./CourierLinks";

type Props = { order: OrderDetail };

/** Risk at a glance (ADMIN.md 4.3): this phone's history, other orders in 24 h, blocks, bot check. */
export function CustomerBox({ order }: Props) {
  const c = order.customer;
  const rate = c ? badRate(c.orders, c.cancelled, c.returned) : null;
  const others = order.risk.samePhone24h + order.risk.sameIp24h;
  return (
    <section className={`${cardClass} flex flex-col gap-2 p-4 text-sm`}>
      <h2 className="text-base font-semibold">Customer</h2>
      {order.account ? (
        <p className="flex flex-wrap items-center gap-2">
          Account: {order.account.name} · {order.account.phone} · {order.account.email}
          {order.account.deleted ? <StatusBadge tone="danger" label="Deleted account" /> : null}
        </p>
      ) : <p className="text-text-muted">Guest order (no account)</p>}
      {c ? (
        <>
          <p>
            <Link href={`/admin/customers/${c.id}`} className="text-accent-text underline">{c.orders} order(s) from this phone</Link>
            {" · "}{c.delivered} delivered · total spent {formatPrice(c.totalSpent)}
          </p>
          <p className="flex flex-wrap items-center gap-2">
            Cancelled or returned: {c.cancelled + c.returned}{rate !== null ? ` (${rate}%)` : ""}
            {rate !== null && rate >= RISK_RATE ? <StatusBadge tone="danger" label="High risk" /> : null}
          </p>
          {c.note ? <p className="rounded-sm bg-bg-subtle p-2">Staff note: {c.note}</p> : null}
        </>
      ) : null}
      {others ? (
        <p className="text-warning">
          {order.risk.samePhone24h} other order(s) from this phone and {order.risk.sameIp24h} from this IP within 24 h
        </p>
      ) : null}
      {order.risk.phoneBlocked ? <StatusBadge tone="danger" label="This phone is blocked" /> : null}
      {order.risk.ipBlocked ? <StatusBadge tone="danger" label="This IP is blocked" /> : null}
      {order.unverified ? <p className="font-semibold text-warning">Unverified: placed without a bot check</p> : null}
      <CourierLinks phone={order.phone} />
    </section>
  );
}
