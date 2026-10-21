"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useCartUi } from "../store";

// The drawer's code is fetched the first time the cart is opened (CART.md section 1).
const CartDrawer = dynamic(() => import("./CartDrawer").then((m) => m.CartDrawer), { ssr: false });

/** Mounted in the shop layout. Renders nothing until the cart is first opened. */
export function CartDrawerHost() {
  const open = useCartUi((s) => s.drawerOpen);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (open) setLoaded(true);
  }, [open]);
  return loaded || open ? <CartDrawer /> : null;
}
