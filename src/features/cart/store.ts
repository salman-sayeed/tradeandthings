"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { addLine, cleanLines } from "./cart-lines";
import type { CartItem } from "./schemas";

type CartState = {
  items: CartItem[];
  /** false until localStorage has been read (after the page loads): badges reserve their space */
  hydrated: boolean;
  /** qty defaults to 1 (cards); the product page sends its stepper value */
  add: (variantId: string, qty?: number) => void;
};

/**
 * The cart: { variantId, qty, addedAt }[] in localStorage, nothing else (CART.md section 1).
 * Names, prices and stock are never stored here. Read after load by `CartSync`, so the
 * server-rendered page never depends on it.
 */
export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      hydrated: false,
      add: (variantId, qty = 1) => set((state) => ({ items: addLine(state.items, variantId, Date.now(), qty) })),
    }),
    {
      name: "tt-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      merge: (persisted, current) => ({
        ...current,
        items: cleanLines((persisted as { items?: unknown } | undefined)?.items, Date.now()),
      }),
      skipHydration: true,
      onRehydrateStorage: () => () => useCart.setState({ hydrated: true }),
    },
  ),
);

type AddedToast = { id: number; name: string; imageSrc: string };

type CartUiState = {
  /** The cart drawer (CART.md). Built in its own task; until then opening only sets this flag. */
  drawerOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  /** One toast at a time: a new add replaces the old one */
  toast: AddedToast | null;
  showAdded: (item: { name: string; imageSrc: string }) => void;
  dismissToast: () => void;
};

export const useCartUi = create<CartUiState>()((set) => ({
  drawerOpen: false,
  openCart: () => set({ drawerOpen: true, toast: null }),
  closeCart: () => set({ drawerOpen: false }),
  toast: null,
  showAdded: (item) => set({ toast: { id: Date.now(), ...item } }),
  dismissToast: () => set({ toast: null }),
}));
