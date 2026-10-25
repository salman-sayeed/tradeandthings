"use client";

import { ShoppingBag } from "lucide-react";
import { countItems } from "@/features/cart/cart-lines";
import { useCart, useCartUi } from "@/features/cart/store";
import { CartBadge } from "./CartBadge";

/** Cart icon with badge. `showLabel` gives the desktop icon-over-label button. Opens the drawer. */
export function CartButton({ showLabel }: { showLabel: boolean }) {
  const openCart = useCartUi((s) => s.openCart);
  const count = useCart((s) => countItems(s.items));
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 text-sm transition-colors duration-200 hover:text-accent-text focus-visible:text-accent-text"
    >
      <span className="relative">
        <ShoppingBag aria-hidden size={22} strokeWidth={1.75} />
        <CartBadge />
      </span>
      {showLabel ? <span aria-hidden>Cart</span> : null}
    </button>
  );
}
