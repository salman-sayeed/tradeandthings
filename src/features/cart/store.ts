"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { addLine, cleanLines, restoreLine, setLineQty } from "./cart-lines";
import type { CartItem } from "./schemas";

type CartState = {
  items: CartItem[];
  /** false until localStorage has been read (after the page loads): badges reserve their space */
  hydrated: boolean;
  /** qty defaults to 1 (cards); the product page sends its stepper value */
  add: (variantId: string, qty?: number) => void;
  setQty: (variantId: string, qty: number) => void;
  /** Removes a line and returns it with its position, for Undo */
  remove: (variantId: string) => { item: CartItem; index: number } | null;
  restore: (item: CartItem, index: number) => void;
  /** After an order: drop the lines that were ordered (CHECKOUT.md section 8) */
  removeMany: (variantIds: string[]) => void;
};

/**
 * The cart: { variantId, qty, addedAt }[] in localStorage, nothing else (CART.md section 1).
 * Names, prices and stock are never stored here. Read after load by `CartSync`, so the
 * server-rendered page never depends on it.
 */
export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hydrated: false,
      add: (variantId, qty = 1) => set((state) => ({ items: addLine(state.items, variantId, Date.now(), qty) })),
      setQty: (variantId, qty) => set((state) => ({ items: setLineQty(state.items, variantId, qty) })),
      remove: (variantId) => {
        const items = get().items;
        const index = items.findIndex((i) => i.variantId === variantId);
        if (index < 0) return null;
        set({ items: items.filter((i) => i.variantId !== variantId) });
        return { item: items[index]!, index };
      },
      restore: (item, index) => set((state) => ({ items: restoreLine(state.items, item, index) })),
      removeMany: (variantIds) => set((state) => ({ items: state.items.filter((i) => !variantIds.includes(i.variantId)) })),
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
  /** The cart drawer (CART.md). CartDrawerHost loads the drawer the first time this is true. */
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
