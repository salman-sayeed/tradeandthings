"use client";

import { useEffect } from "react";
import { useCart } from "../store";

/** Reads the stored cart after load and keeps tabs in sync (CART.md section 8). Renders nothing. */
export function CartSync() {
  useEffect(() => {
    void useCart.persist.rehydrate();
    const onStorage = (event: StorageEvent) => {
      if (event.key === useCart.persist.getOptions().name) void useCart.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return null;
}
