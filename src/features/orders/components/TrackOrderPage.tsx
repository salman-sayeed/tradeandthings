"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format-date";
import { fetchOrder } from "../fetch-order";
import { readRecentOrders, rememberOrder, type RecentOrder } from "../recent-orders";
import { TrackLookupForm } from "./TrackLookupForm";

/** /track-order: lookup form and "Your recent orders" from this browser (TRACK-ORDER.md 2). */
export function TrackOrderPage() {
  const router = useRouter();
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  useEffect(() => setRecent(readRecentOrders()), []);

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold uppercase text-accent-text">Live order tracking</p>
        <h1 className="text-2xl font-semibold lg:text-3xl">Track your order</h1>
        <p className="text-text-muted">Enter your order number and the phone number you ordered with.</p>
        {recent.length ? (
          <section aria-labelledby="recent-title" className="mt-6">
            <h2 id="recent-title" className="text-lg font-semibold">Your recent orders</h2>
            <ul className="mt-2 flex flex-col">
              {recent.map((o) => (
                <li key={o.number}>
                  <Link href={`/order/${o.number}`} className="flex min-h-11 items-center justify-between gap-4 border-b border-border py-2 hover:bg-bg-subtle">
                    <span className="font-medium tabular-nums">{o.number}</span>
                    <span className="text-sm text-text-muted">{formatDate(new Date(o.placedAt).toISOString())}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      <TrackLookupForm
        onLookup={async (v) => {
          const result = await fetchOrder(v.number, v.phone);
          if (!result.ok) return result.message;
          rememberOrder(result.order.orderNumber, result.phone!, Date.parse(result.order.placedAt));
          router.push(`/order/${result.order.orderNumber}`);
          return null;
        }}
      />
    </div>
  );
}
