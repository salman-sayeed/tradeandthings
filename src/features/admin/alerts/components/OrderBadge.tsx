"use client";

import { useOrderCount } from "./OrderAlertsProvider";

/** The unconfirmed-order count as a small badge; nothing when there are none (ADMIN.md 4.2). */
export function OrderBadge() {
  const count = useOrderCount();
  if (!count) return null;
  return (
    <span className="rounded-full bg-price px-2 text-xs font-semibold leading-5 text-on-price">
      {count}
      <span className="sr-only"> unconfirmed</span>
    </span>
  );
}
