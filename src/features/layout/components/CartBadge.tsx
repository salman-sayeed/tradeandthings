"use client";

import { countItems } from "@/features/cart/cart-lines";
import { useCart } from "@/features/cart/store";

/** Item count on the cart icon. Fixed-size box, empty until the cart loads: no layout jump. */
export function CartBadge() {
  const count = useCart((s) => countItems(s.items));
  const hydrated = useCart((s) => s.hydrated);
  if (!hydrated || count === 0) return null;
  return (
    <span
      key={count}
      aria-hidden
      className="bump absolute -right-2 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-price px-1 text-xs font-semibold text-on-price tabular-nums"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
