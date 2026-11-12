import { Package } from "lucide-react";
import Link from "next/link";
import type { AccountOrderRow } from "../types";
import { EmptyState } from "./EmptyState";
import { OrderRow } from "./OrderRow";

type Props = {
  rows: AccountOrderRow[];
  /** for the pager; omit on the overview */
  pager?: { page: number; pages: number };
};

/** The account's orders, newest first (ACCOUNT.md section 4), or the empty state. */
export function OrderList({ rows, pager }: Props) {
  if (rows.length === 0) {
    return (
      <EmptyState icon={Package} title="You have no orders yet" action={{ href: "/", label: "Start shopping" }}>
        <p className="max-w-sm text-sm text-text-muted">
          Orders placed without logging in are not shown here.{" "}
          <Link href="/track-order" className="text-accent-text underline">Track them with your order number and phone.</Link>
        </p>
      </EmptyState>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        {rows.map((o) => <OrderRow key={o.orderNumber} {...o} />)}
      </ul>
      {pager && pager.pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm">
          {pager.page > 1 ? (
            <Link href={`/account/orders?page=${pager.page - 1}`} className="flex min-h-11 items-center rounded-sm border border-border px-4 hover:bg-bg-subtle">Previous</Link>
          ) : <span />}
          <span className="text-text-muted">Page {pager.page} of {pager.pages}</span>
          {pager.page < pager.pages ? (
            <Link href={`/account/orders?page=${pager.page + 1}`} className="flex min-h-11 items-center rounded-sm border border-border px-4 hover:bg-bg-subtle">Next</Link>
          ) : <span />}
        </nav>
      ) : null}
    </div>
  );
}
