"use client";

import { useState } from "react";
import { setLineQty } from "@/features/cart/cart-lines";
import type { CartItem } from "@/features/cart/schemas";
import { useCart } from "@/features/cart/store";

/**
 * The lines being ordered (CHECKOUT.md section 3): the cart, or only the Buy Now item
 * (`?buy=<variantId>`, quantity 1) without touching the cart.
 */
export function useCheckoutItems(buyVariantId: string | null) {
  const cartItems = useCart((s) => s.items);
  const cartHydrated = useCart((s) => s.hydrated);
  const setCartQty = useCart((s) => s.setQty);
  const removeFromCart = useCart((s) => s.remove);
  const [buyItems, setBuyItems] = useState<CartItem[]>(() =>
    buyVariantId ? [{ variantId: buyVariantId, qty: 1, addedAt: 0 }] : [],
  );

  if (buyVariantId) {
    return {
      items: buyItems,
      ready: true,
      isBuyNow: true,
      setQty: (variantId: string, qty: number) => setBuyItems((items) => setLineQty(items, variantId, qty)),
      remove: (variantId: string) => setBuyItems((items) => items.filter((i) => i.variantId !== variantId)),
    };
  }
  return {
    items: cartItems,
    ready: cartHydrated,
    isBuyNow: false,
    setQty: setCartQty,
    remove: (variantId: string) => void removeFromCart(variantId),
  };
}
