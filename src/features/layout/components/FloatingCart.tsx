"use client";

import { ShoppingBag } from "lucide-react";
import { usePathname } from "next/navigation";
import { countItems } from "@/features/cart/cart-lines";
import { useCart, useCartUi } from "@/features/cart/store";

/** Desktop only: bag icon with the item count, right edge, vertically centered. Hidden on
 *  /checkout and when the cart is empty. Count only: the browser stores no prices. */
export function FloatingCart() {
  const count = useCart((s) => countItems(s.items));
  const openCart = useCartUi((s) => s.openCart);
  const pathname = usePathname();
  if (count === 0 || pathname.startsWith("/checkout")) return null;
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Open cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="fixed right-0 top-1/2 z-[var(--z-floating)] hidden -translate-y-1/2 flex-col items-center gap-1 rounded-l-md bg-accent px-3 py-3 text-on-accent shadow-popover hover:bg-primary lg:flex"
    >
      <ShoppingBag aria-hidden size={24} strokeWidth={1.75} />
      <span className="text-xs font-semibold tabular-nums">{count > 99 ? "99+" : count}</span>
    </button>
  );
}
