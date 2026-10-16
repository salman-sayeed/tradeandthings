"use client";

import { useEffect, useRef, useState } from "react";
import { useCartUi } from "../store";
import { AddedToast } from "./AddedToast";

const TOAST_MS = 3000;

/** Shows the add-to-cart toast under the header; auto-dismisses, pauses on hover or focus. */
export function CartToastHost() {
  const toast = useCartUi((s) => s.toast);
  const dismiss = useCartUi((s) => s.dismissToast);
  const openCart = useCartUi((s) => s.openCart);
  const [paused, setPaused] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!toast || paused) return;
    timer.current = setTimeout(dismiss, TOAST_MS);
    return () => clearTimeout(timer.current);
  }, [toast, paused, dismiss]);

  return (
    <div
      aria-live="polite"
      className="fixed right-[var(--gutter)] top-[calc(var(--navbar-h)+8px)] z-[var(--z-toast)] max-lg:left-[var(--gutter)] max-lg:flex max-lg:justify-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {toast ? (
        <AddedToast key={toast.id} name={toast.name} imageSrc={toast.imageSrc} onViewCart={openCart} />
      ) : null}
    </div>
  );
}
