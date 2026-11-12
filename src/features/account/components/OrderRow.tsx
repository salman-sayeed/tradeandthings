import { ChevronRight, ImageOff } from "lucide-react";
import Link from "next/link";
import { formatDateTime } from "@/lib/format-date";
import { formatPrice } from "@/lib/format-price";
import type { AccountOrderRow } from "../types";
import { PaymentStateBadge } from "./PaymentStateBadge";
import { StatusBadge } from "./StatusBadge";

/** One order in the account list; the whole row opens the order page (ACCOUNT.md section 4). */
export function OrderRow(order: AccountOrderRow) {
  return (
    <li>
      <Link href={`/order/${order.orderNumber}`}
        className="flex items-center gap-3 rounded-md border border-border bg-bg p-3 hover:bg-bg-subtle">
        {order.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- small thumbnail from storage, no optimisation (budget rule)
          <img src={order.imageUrl} alt="" width={56} height={70} loading="lazy" className="aspect-[4/5] w-14 shrink-0 rounded-sm object-cover" />
        ) : (
          <span aria-hidden className="flex aspect-[4/5] w-14 shrink-0 items-center justify-center rounded-sm bg-bg-subtle text-text-muted">
            <ImageOff size={18} />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-semibold">{order.orderNumber}</span>
            <span className="text-xs text-text-muted">{formatDateTime(order.placedAt)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>{order.itemCount} {order.itemCount === 1 ? "item" : "items"} · {formatPrice(order.total)}</span>
            <StatusBadge status={order.status} />
          </div>
          <PaymentStateBadge {...order} />
        </div>
        <ChevronRight aria-hidden size={18} className="shrink-0 text-text-muted" />
      </Link>
    </li>
  );
}
