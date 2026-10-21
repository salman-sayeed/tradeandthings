"use client";

import { useEffect, useState } from "react";

type MobileStickyBarProps = {
  /** The 2 x 2 button block: the bar shows once it has scrolled up out of view */
  target: React.RefObject<HTMLElement | null>;
  canBuy: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
};

const BAR_SPACE = "calc(72px + env(safe-area-inset-bottom))";

/**
 * Below 1024 px: Add to cart + Buy now fixed to the bottom once the buttons scroll away
 * (section 8). Hidden while any dialog is open (lightbox, size chart). While it shows, the
 * page gets bottom padding so the footer's last line stays visible.
 */
export function MobileStickyBar({ target, canBuy, onAddToCart, onBuyNow }: MobileStickyBarProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const body = document.body;
    const update = () => {
      const on = visible && !desktop.matches;
      body.style.paddingBottom = on ? BAR_SPACE : "";
      if (on) body.dataset.stickyBar = "";
      else delete body.dataset.stickyBar;
    };
    update();
    desktop.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      body.style.paddingBottom = "";
      delete body.dataset.stickyBar;
    };
  }, [visible]);

  if (!visible) return null;
  const base = "min-h-12 rounded-md px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <div className="fixed inset-x-0 bottom-0 z-[var(--z-floating)] grid grid-cols-2 gap-3 border-t border-border bg-bg px-[var(--gutter)] pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 shadow-popover lg:hidden [body:has(dialog[open])_&]:hidden">
      <button type="button" disabled={!canBuy} onClick={onAddToCart} className={`${base} bg-accent text-on-accent hover:bg-primary`}>
        Add to cart
      </button>
      <button type="button" disabled={!canBuy} onClick={onBuyNow} className={`${base} bg-text text-on-dark hover:opacity-90`}>
        Buy now
      </button>
    </div>
  );
}
