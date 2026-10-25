"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

const SHOW_AFTER_PX = 400;

/** Circle button, bottom right, after scrolling about 400 px. Instant with reduced motion. */
export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER_PX);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      aria-label="Scroll to top"
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }}
      className="fixed bottom-[calc(16px+var(--bottom-bar-h,0px)+env(safe-area-inset-bottom))] [body[data-sticky-bar]_&]:bottom-[calc(88px+env(safe-area-inset-bottom))] right-[var(--gutter)] z-[var(--z-floating)] flex size-11 items-center justify-center rounded-full border border-border bg-bg shadow-popover hover:bg-accent hover:text-on-accent"
    >
      <ArrowUp aria-hidden size={20}  color="#6b6b6b"/>
    </button>
  );
}
