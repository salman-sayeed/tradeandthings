import Link from "next/link";
import { formatDate } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import { badRate } from "../../orders/status";
import type { CustomerRow } from "../server/queries";

type Props = { rows: CustomerRow[] };

/** Customers by last order: orders, total spent, cancelled and returned rate, blocked. */
export function CustomerList({ rows }: Props) {
  if (!rows.length) return <p className="text-sm text-text-muted">No customers found.</p>;
  return (
    <ul className="flex flex-col divide-y divide-border border-y border-border">
      {rows.map((c) => {
        const rate = badRate(c.orders, c.cancelled, c.returned);
        return (
          <li key={c.id}>
            <Link href={`/admin/customers/${c.id}`}
              className="flex flex-wrap gap-x-3 gap-y-1 py-2 text-sm md:grid md:grid-cols-[1fr_7rem_5rem_7rem_8rem_8rem_5rem] md:items-center">
              <span className="w-full font-semibold md:w-auto">{c.name}</span>
              <span className="font-mono">{c.phone}</span>
              <span>{c.orders} order(s)</span>
              <span>{formatPrice(c.totalSpent)}</span>
              <span className={rate !== null && rate >= 30 ? "text-danger" : "text-text-muted"}>
                {rate === null ? "" : `${rate}% cancel/return`}
              </span>
              <span className="text-text-muted">{c.lastOrderAt ? formatDate(c.lastOrderAt) : ""}</span>
              <span className="font-semibold text-danger">{c.blocked ? "Blocked" : ""}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
